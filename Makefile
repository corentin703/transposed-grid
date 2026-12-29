SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help
.PHONY: help setup dev stop build check

# Relance via devenv si l'on n'est pas déjà dans son shell.
DX := $(if $(DEVENV_ROOT),,devenv shell -- )

help: ## Affiche cette aide
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | sed -E 's/:.*## /\t/'

setup: ## Installe les dépendances
	$(DX)setup

dev: ## Compile puis sert les exemples (ports 5301 à 5303)
	$(DX)npm run build
	$(DX)devenv up -d
	@printf '\nExemples (arrêt : make stop) :\n  JavaScript  http://localhost:5301\n  React       http://localhost:5302\n  Angular     http://localhost:5303\n'

stop: ## Arrête les serveurs
	$(DX)devenv processes down

build: ## Compile les paquets
	$(DX)npm run build

check: ## Même script que la CI
	$(DX)bash scripts/ci.sh
