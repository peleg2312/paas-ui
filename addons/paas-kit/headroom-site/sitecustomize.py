"""paas-kit: fixes for headroom-ai 0.45.0, loaded only by the Headroom service (paas-kit run-headroom puts this
directory on PYTHONPATH). Nothing else on the VM sees it. Each patch is applied when its module loads; if a later
Headroom renames what it patches, that patch does nothing (scripts/headroom-check.py then shows what changed).

1. headroom.proxy.server - with --workers above 1, Headroom hands its settings to each worker as JSON, which turns
   the tool-name sets into lists; only one field is turned back. A worker then stops at start-up ("unsupported
   operand type(s) for |: 'set' and 'list'") as soon as --protect-tool-results or --exclude-tools is given. This
   turns them back into sets.
2. headroom.transforms.content_router - file reads by shell command: with HEADROOM_PROTECT_READS=1 Headroom passes
   the output of cat / head / tail / nl / sed -n / less / more verbatim only when it is not JSON, CSV, a log, a diff,
   HTML or search output; those were minified or made a table, which breaks the model's next edit of that file and
   changes the last lines of a `tail`. Here every non-empty read output is passed verbatim.
3. headroom.transforms.content_router - with PAAS_KIT_SAFE=1 (profile safe): Headroom's DiffCompressor has no
   switch (--compressor does not cover it) and, when no lossless fold applies, it drops hunks and trims context
   lines of a diff without any marker (measured: 2 of 12 hunks and 21 context lines gone from a `git diff`). Here
   it is never used, so a diff reaches the model as printed.
4. headroom.transforms.content_router - a tool result Claude Code marks as failed (is_error) is passed verbatim only
   up to 8000 characters; a longer one (e.g. a JSON error body with many causes) was made a table. Here it is passed
   verbatim at any size. Results that are only recognised as errors by their text keep Headroom's 8000-character
   limit (otherwise a 400 KB `kubectl get pods -o json` with one CrashLoopBackOff pod would never be compacted).
   omp's results carry no such flag; its error text is never changed in profile safe anyway (no text compressor).
   (The limit is 8000 in Headroom's ContentRouterConfig; if a later Headroom changes it, the patch keeps that value.)
5. headroom.proxy.tool_schema_compaction - with PAAS_KIT_SAFE=1: Headroom rewrites the tool definitions of every
   request (no switch): each description's line breaks and indentation become single spaces (omp: 159 line breaks
   -> 2; Claude Code: 147 -> 0, which flattens its multi-line examples such as the git commit heredoc) and $schema,
   title, examples, example, deprecated, readOnly, writeOnly, markdownDescription, $id, $comment are dropped. It
   saved about 1-3% of the tool definitions, which the model server's prefix cache holds anyway. Here the tool
   definitions are forwarded as the engine sent them (Headroom still sorts Anthropic tools by name, deterministic)."""
import os
import importlib.abc
import importlib.machinery
import sys

_SETS = {"protect_tool_results": frozenset, "exclude_tools": set, "compressors": set}


def _patch_server(mod):
    orig = getattr(mod, "_proxy_config_from_env", None)
    if orig is None or getattr(orig, "_paas_kit", False):
        return

    def _proxy_config_from_env():
        cfg = orig()
        for name, kind in _SETS.items():
            if isinstance(getattr(cfg, name, None), list):
                setattr(cfg, name, kind(getattr(cfg, name)))
        return cfg

    _proxy_config_from_env._paas_kit = True
    mod._proxy_config_from_env = _proxy_config_from_env


def _patch_router(mod):
    gate = getattr(mod, "_read_output_should_be_protected", None)
    if gate is not None and not getattr(gate, "_paas_kit", False):
        def _read_output_should_be_protected(text):
            return isinstance(text, str) and bool(text)

        _read_output_should_be_protected._paas_kit = True
        mod._read_output_should_be_protected = _read_output_should_be_protected
    cfg = getattr(mod, "ContentRouterConfig", None)
    detect = getattr(mod, "content_has_strong_error_indicators", None)
    post = getattr(cfg, "__post_init__", None)
    if cfg is not None and detect is not None and not getattr(post, "_paas_kit", False):
        limit = getattr(cfg, "error_protection_max_chars", 8000)

        def content_has_strong_error_indicators(text, *a, **k):
            return isinstance(text, str) and len(text) <= limit and detect(text, *a, **k)

        def __post_init__(self):
            if post is not None:
                post(self)
            self.error_protection_max_chars = sys.maxsize      # is_error: any size; text match: `limit` (above)

        __post_init__._paas_kit = True
        cfg.__post_init__ = __post_init__
        mod.content_has_strong_error_indicators = content_has_strong_error_indicators
    router = getattr(mod, "ContentRouter", None)
    if os.environ.get("PAAS_KIT_SAFE") == "1" and hasattr(router, "_get_diff_compressor") \
            and not getattr(router._get_diff_compressor, "_paas_kit", False):
        def _get_diff_compressor(self):
            return None                 # the DIFF branch then leaves the diff as it is

        _get_diff_compressor._paas_kit = True
        router._get_diff_compressor = _get_diff_compressor


def _patch_tool_schemas(mod):
    orig = getattr(mod, "compact_tools", None)
    if os.environ.get("PAAS_KIT_SAFE") != "1" or orig is None or getattr(orig, "_paas_kit", False):
        return

    def compact_tools(payload, *a, **k):
        return payload, False, 0, 0     # (payload, modified, before_bytes, after_bytes): left as sent

    compact_tools._paas_kit = True
    mod.compact_tools = compact_tools


_PATCHES = {"headroom.proxy.server": _patch_server, "headroom.transforms.content_router": _patch_router,
            "headroom.proxy.tool_schema_compaction": _patch_tool_schemas}


class _Finder(importlib.abc.MetaPathFinder):
    def find_spec(self, name, path, target=None):
        patch = _PATCHES.get(name)
        if patch is None:
            return None
        spec = importlib.machinery.PathFinder.find_spec(name, path)
        if spec is None or spec.loader is None or not hasattr(spec.loader, "exec_module"):
            return spec
        run = spec.loader.exec_module

        def exec_module(module):
            run(module)
            try:
                patch(module)
            except Exception:       # never keep Headroom from starting
                pass

        spec.loader.exec_module = exec_module
        return spec


sys.meta_path.insert(0, _Finder())
