SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help
.PHONY: help setup dev stop build check site

# Go through devenv unless already in its shell.
DX := $(if $(DEVENV_ROOT),,devenv shell -- )

help: ## Show this help
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'

setup: ## Install dependencies
	$(DX)setup

dev: ## Build, then serve the examples (ports 5301 to 5303)
	$(DX)npm run build
	$(DX)devenv up -d
	@printf '\nExamples (stop with make stop):\n  JavaScript  http://localhost:5301\n  React       http://localhost:5302\n  Angular     http://localhost:5303\n'

stop: ## Stop the servers
	$(DX)devenv processes down

build: ## Build the packages
	$(DX)npm run build

site: ## Serve the documentation site (http://localhost:4321/transposed-grid/)
	$(DX)npm run build:packages
	$(DX)npm run build:site
	$(DX)npx vite preview site --base /transposed-grid/ --port 4321 --strictPort

check: ## Same script as CI
	$(DX)bash scripts/ci.sh
