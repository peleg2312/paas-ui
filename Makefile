# make test        the quick tests (scripts/run_tests.sh)
# make ui-status   is ui/bundle built from the current ui/build? (it is rebuilt only by hand or for a release)
# make ui-bundle   build ui/bundle here (needs internet, node 22, docker); do not commit it in a branch
.PHONY: test ui-status ui-bundle
test:
	sh scripts/run_tests.sh
ui-status:
	@sh scripts/ui-status.sh
ui-bundle:
	sh ui/build/build-bundle.sh
	git rev-parse HEAD:ui/build > ui/bundle/SOURCE
	@echo "built; to drop it again before you commit: git checkout origin/main -- ui/bundle"
