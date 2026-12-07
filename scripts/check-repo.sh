#!/bin/sh
# Repository checks run by CI and before pushing.
# Usage: scripts/check-repo.sh [commit-range]   (default: origin/main..HEAD)
set -u

range=${1:-origin/main..HEAD}
cd "$(git rev-parse --show-toplevel)" || exit 2
failed=0

fail() {
  echo "FAIL: $1"
  failed=1
}

# Rule 1: nothing matching the "Local tooling, never committed" section of .gitignore is tracked
patterns=$(sed -n '/^# Local tooling, never committed$/,/^$/p' .gitignore | grep -v '^#' | grep -v '^$')
if [ -z "$patterns" ]; then
  fail "local tooling section not found in .gitignore"
else
  tracked=$(printf '%s\n' "$patterns" | git ls-files --cached --ignored --exclude-from=/dev/stdin)
  if [ -n "$tracked" ]; then
    fail "local tooling files are tracked:"
    printf '%s\n' "$tracked" | sed 's/^/  /'
  fi
fi

# Rule 2: no attribution trailers in the commit messages of the range
if git rev-parse --verify --quiet "${range%%..*}^{commit}" >/dev/null; then
  for commit in $(git rev-list "$range"); do
    hits=$(git log -1 --format=%B "$commit" | grep -inE '^co-authored-by:|generated with')
    if [ -n "$hits" ]; then
      fail "commit $(git log -1 --format='%h %s' "$commit") has an attribution line:"
      printf '%s\n' "$hits" | sed 's/^/  /'
    fi
  done
else
  echo "skip: commit range base ${range%%..*} not found"
fi

# Rule 3: no env file other than .env.example is tracked
envs=$(git ls-files | grep -E '(^|/)\.env(\..+)?$' | grep -vE '(^|/)\.env\.example$')
if [ -n "$envs" ]; then
  fail "env files are tracked:"
  printf '%s\n' "$envs" | sed 's/^/  /'
fi

if [ "$failed" -eq 0 ]; then
  echo "Repository checks passed."
fi
exit "$failed"
