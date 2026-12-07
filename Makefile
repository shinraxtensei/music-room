SHELL := /bin/sh

COMPOSE := docker compose
COMPOSE_DEV := docker compose -f compose.yaml -f compose.dev.yaml
PROJECT := music-room

s ?= api

.PHONY: all clean fclean re dev down logs logs-requests ps test migrate migration seed env help check

all: check ## Build and start the defense setup, wait until healthy
	@echo "Building and starting $(PROJECT)..."
	@$(COMPOSE) up -d --build --wait
	@get() { sed -n "s/^$$1=//p" .env | tail -n 1; }; \
	api=$$(get API_PORT); mail=$$(get MAILPIT_UI_PORT); \
	echo ""; \
	echo "Ready."; \
	echo "  API      http://localhost:$$api/api/v1"; \
	echo "  Docs     http://localhost:$$api/api/docs"; \
	echo "  Health   http://localhost:$$api/api/v1/health"; \
	echo "  Mailpit  http://localhost:$$mail"

clean: ## Stop and remove containers, keep the database volume
	@echo "Stopping $(PROJECT)..."
	@$(COMPOSE_DEV) down --remove-orphans

fclean: ## clean, then remove volumes and the images built for the project
	@echo "Removing containers, volumes and images of $(PROJECT)..."
	@$(COMPOSE_DEV) down -v --remove-orphans
	@ids=$$(docker image ls -q --filter label=com.docker.compose.project=$(PROJECT)); \
	[ -z "$$ids" ] || docker image rm -f $$ids >/dev/null
	@echo "Done."

re: ## fclean, then all
	@$(MAKE) fclean
	@$(MAKE) all

dev: check ## Start the dev setup in the foreground with hot reload
	@$(COMPOSE_DEV) up --build

down: ## Stop whichever setup is running
	@$(COMPOSE_DEV) down --remove-orphans

logs: ## Follow api logs (another service: make logs s=postgres)
	@$(COMPOSE_DEV) logs -f $(s)

logs-requests: ## Follow the api's request log lines only
	@$(COMPOSE_DEV) logs -f --no-log-prefix api | grep --line-buffered -E '"context":"Request"|\[Request\]'

ps: ## List the project's containers
	@$(COMPOSE_DEV) ps -a

test: check ## Run unit then e2e tests inside the dev container
	@$(COMPOSE_DEV) run --rm --build api sh -c "npm test && npm run test:e2e"

migrate: check ## Apply pending migrations and the seed
	@$(COMPOSE_DEV) run --rm --build migrate

migration: check ## Write a migration from schema changes: make migration name=<name>
	@[ -n "$(name)" ] || { echo "Missing name. Usage: make migration name=add_users"; exit 1; }
	@$(COMPOSE_DEV) run --rm --build api npm run db:migrate:dev -- --name "$(name)"

seed: check ## Run the seed
	@$(COMPOSE_DEV) run --rm --build migrate npx prisma db seed

env: ## Create .env from .env.example if it does not exist
	@if [ -f .env ]; then \
		echo ".env already exists, left unchanged."; \
	else \
		cp .env.example .env && echo "Created .env from .env.example. Fill in the values, then run make."; \
	fi

help: ## List the targets
	@echo "Usage: make [target]"
	@echo ""
	@awk 'BEGIN { FS = ":.*## " } /^[a-z-]+:.*## / { printf "  %-14s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

check:
	@command -v docker >/dev/null 2>&1 || { echo "Docker is not installed."; exit 1; }
	@docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 is required (the 'docker compose' command)."; exit 1; }
	@docker info >/dev/null 2>&1 || { echo "Docker is installed but not running. Start Docker and retry."; exit 1; }
	@[ -f .env ] || { echo ".env is missing: run 'make env', then fill in .env"; exit 1; }
	@missing=""; \
	for key in $$(sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/\1/p' .env.example); do \
		value=$$(sed -n "s/^$$key=//p" .env | tail -n 1); \
		case "$$value" in ""|'""'|"''") missing="$$missing $$key" ;; esac; \
	done; \
	[ -z "$$missing" ] || { echo "Missing or empty in .env:$$missing"; echo "Copy them from .env.example and fill them in."; exit 1; }
