"""paas-kit: a fix for headroom-ai 0.45.0, loaded only by the Headroom service (paas-kit run-headroom puts this
directory on PYTHONPATH). Nothing else on the VM sees it.

With --workers above 1, Headroom hands its settings to each worker as JSON, which turns the tool-name sets into
lists; only one field is turned back. A worker then stops at start-up ("unsupported operand type(s) for |: 'set'
and 'list'") as soon as --protect-tool-results or --exclude-tools is given. This turns them back into sets when
headroom.proxy.server loads. If a later Headroom renames the function, nothing is changed."""
import importlib.abc
import importlib.machinery
import sys

_SETS = {"protect_tool_results": frozenset, "exclude_tools": set, "compressors": set}


def _patch(mod):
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


class _Finder(importlib.abc.MetaPathFinder):
    def find_spec(self, name, path, target=None):
        if name != "headroom.proxy.server":
            return None
        spec = importlib.machinery.PathFinder.find_spec(name, path)
        if spec is None or spec.loader is None or not hasattr(spec.loader, "exec_module"):
            return spec
        run = spec.loader.exec_module

        def exec_module(module):
            run(module)
            try:
                _patch(module)
            except Exception:       # never keep Headroom from starting
                pass

        spec.loader.exec_module = exec_module
        return spec


sys.meta_path.insert(0, _Finder())
