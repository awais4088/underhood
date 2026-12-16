# Underhood: everyday commands. Run `make` (or `make help`) to list them.
# Most targets accept s=<service> to act on one service: db, backend or frontend.

.DEFAULT_GOAL := help
SHELL := /bin/bash

-include .env
FRONTEND_PORT ?= 5173
BACKEND_PORT ?= 8001
APP_PORT ?= 8080

COMPOSE := docker compose
COMPOSE_PROD := docker compose -f compose.yaml -f compose.prod.yaml
s ?=

.PHONY: help setup up down restart logs ps build rebuild \
        shell-backend shell-frontend db-shell \
        test test-backend test-frontend lint format \
        prod-up prod-down prod-logs db-reset clean

## ----- Running the app (development, hot reload) -----

help: ## Show this list of commands
	@awk 'BEGIN {FS = ":.*## "} \
		/^## / {printf "\n\033[1m%s\033[0m\n", substr($$0, 4)} \
		/^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: ## Create .env and backend/.env from the examples (never overwrites)
	@test -f .env || { cp .env.example .env && echo "Created .env"; }
	@test -f backend/.env || { cp backend/.env.example backend/.env && echo "Created backend/.env: set LLM_API_KEY in it"; }

up: setup ## Start the app in the background (builds images if needed)
	$(COMPOSE) up -d --build
	@echo ""
	@echo "  App:      http://localhost:$(FRONTEND_PORT)"
	@echo "  API docs: http://localhost:$(BACKEND_PORT)/docs"
	@echo "  Logs:     make logs"

down: ## Stop the app (the database is kept)
	$(COMPOSE) down

restart: ## Restart all services, or one with s=backend (also applies .env changes)
	$(COMPOSE) up -d --force-recreate $(s)

logs: ## Follow logs of all services, or one with s=backend
	$(COMPOSE) logs -f --tail=100 $(s)

ps: ## Show running services and their health
	$(COMPOSE) ps

build: ## Build images (s=backend for one)
	$(COMPOSE) build $(s)

rebuild: ## Rebuild images from scratch and restart (after dependency changes)
	$(COMPOSE) build --no-cache $(s)
	# --renew-anon-volumes: the frontend keeps node_modules in an anonymous volume; without a
	# fresh one the container would keep the old packages and miss newly added dependencies.
	$(COMPOSE) up -d --force-recreate --renew-anon-volumes $(s)

## ----- Shells -----

shell-backend: ## Open a shell in the backend container
	$(COMPOSE) exec backend bash

shell-frontend: ## Open a shell in the frontend container
	$(COMPOSE) exec frontend sh

db-shell: ## Open psql in the database container
	$(COMPOSE) exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

## ----- Quality checks (run inside containers) -----

test: test-backend test-frontend ## Run all tests

test-backend: ## Run backend tests (pytest)
	$(COMPOSE) run --rm --no-deps backend python -m pytest

test-frontend: ## Run frontend tests (Vitest)
	$(COMPOSE) run --rm --no-deps frontend npm test

lint: ## Lint and check formatting (Ruff, ESLint, Prettier)
	$(COMPOSE) run --rm --no-deps backend sh -c 'ruff check app tests && ruff format --check app tests'
	$(COMPOSE) run --rm --no-deps frontend sh -c 'npm run lint && npm run format:check'

format: ## Auto-format the code (Ruff, Prettier)
	$(COMPOSE) run --rm --no-deps backend sh -c 'ruff check --fix app tests && ruff format app tests'
	$(COMPOSE) run --rm --no-deps frontend npm run format

## ----- Production-like stack (nginx + built frontend) -----

prod-up: setup ## Start the production-like stack
	$(COMPOSE_PROD) up -d --build
	@echo ""
	@echo "  App: http://localhost:$(APP_PORT)"

prod-down: ## Stop the production-like stack
	$(COMPOSE_PROD) down

prod-logs: ## Follow logs of the production-like stack (s=backend for one)
	$(COMPOSE_PROD) logs -f --tail=100 $(s)

## ----- Data and cleanup (destructive, asks first) -----

db-reset: ## Delete all app data (database volume), then start fresh
	@read -p "Delete ALL Underhood data (progress, attempts, interviews)? Type 'yes': " answer; \
		[ "$$answer" = "yes" ] || { echo "Cancelled."; exit 1; }
	$(COMPOSE) down -v
	$(COMPOSE) up -d

clean: ## Remove containers, volumes and images built for this app
	@read -p "Remove Underhood containers, data volume and images? Type 'yes': " answer; \
		[ "$$answer" = "yes" ] || { echo "Cancelled."; exit 1; }
	$(COMPOSE) down -v --rmi local --remove-orphans
