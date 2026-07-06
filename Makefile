# .DEFAULT_GOAL为makefile自带变量, 用于设置默认目标
# https://www.gnu.org/software/make/manual/html_node/Special-Variables.html
.DEFAULT_GOAL := all

# Build options
# 代码根目录
ROOT_PACKAGE=github.com/wangweihong/omnimam-web


.PHONY: all
all: tidy gen proto format lint cover build

include scripts/make-rules/common.mk # make sure include common.mk at the first include line
include scripts/make-rules/frontend-image.mk
include scripts/make-rules/tools.mk


.PHONY: compose
compose: frontend.image
	@OMNIMAM_FRONTEND_IMAGE=$(FRONTEND_IMAGE_TAG) \
		docker compose -f deployments/docker-compose.yaml down
	@OMNIMAM_FRONTEND_IMAGE=$(FRONTEND_IMAGE_TAG) \
		docker compose -f deployments/docker-compose.yaml up -d

# Usage

define USAGE_OPTIONS

Options:
  DEBUG            Whether to generate debug symbols. Default is 0.
  BINS             The binaries to build. Default is all of cmd.
                   This option is available when using: make build/build.multiarch
                   Example: make build BINS="apiserver taskworker"
  FRONTEND_IMAGE   Frontend image name. This option is available when using:
                   make frontend.image/frontend.image.push
                   Example: make frontend.image FRONTEND_VERSION=latest
  REGISTRY_PREFIX  Docker registry prefix. Default is "".
                   Example: make push REGISTRY_PREFIX=harbor.registry.wang/exampled VERSION=v1.6.2
  PLATFORMS        The multiple platforms to build. Default is linux/amd64 and linux/arm64.
                   This option is available when using: make build.multiarch/image.build.multiarch/build.image.multiarch
                   Example: make image.build.multiarch IMAGES="apiserver taskworker" PLATFORMS="linux/amd64 linux/arm64".
                   Support PLATFORMS check `go tool dist list` shows.
  VERSION          The version information compiled into binaries.
                   The default is obtained from gsemver or git.
  V                Set to 1 enable verbose build. Default is 0.
endef
export USAGE_OPTIONS


## clean: Remove all files that are created by building.
.PHONY: clean
clean:
	@echo "===========> Cleaning all build output"
	@-rm -vrf $(OUTPUT_DIR)


## tools: Install dependent tools.
.PHONY: tools
tools:
	@$(MAKE) tools.install


## help: Show this help info.
# 这里会提取target上一行的\#\#注释并生成到Makefile help文档中
.PHONY: help
help: Makefile
	@echo -e "\nUsage: make <TARGETS> <OPTIONS> ...\n\nTargets:"
	@sed -n 's/^##//p' $< | column -t -s ':' | sed -e 's/^/ /'
	@echo "$$USAGE_OPTIONS"
