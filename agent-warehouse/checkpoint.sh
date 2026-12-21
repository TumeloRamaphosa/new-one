#!/usr/bin/env bash
# Run ONLY on a dedicated clean clone/worktree of the feature branch, not another agent's tree.
# Does not stage any edits: only already committed, reviewed code is pushed.
set -euo pipefail
branch="feat/agent-warehouse"
root="$(git rev-parse --show-toplevel)"
cd "$root"
test "$(git branch --show-current)" = "$branch" || { echo "Wrong branch; refusing."; exit 2; }
remote="$(git remote get-url --push origin)"
case "$remote" in https://github.com/TumeloRamaphosa/new-one.git|git@github.com:TumeloRamaphosa/new-one.git|https://github.com/TumeloRamaphosa/new-one) ;; *) echo "Wrong remote; refusing."; exit 2;; esac
test -z "$(git status --porcelain)" || { echo "Uncommitted work; refusing."; exit 2; }
git fetch origin "$branch"
git merge-base --is-ancestor "origin/$branch" HEAD || { echo "Remote changed; review manually."; exit 2; }
if test "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$branch")"; then echo "No new commits."; exit 0; fi
# Only reviewed source paths are permitted; private feeds/assets are never eligible.
allowed='^agent-warehouse/(server\.py|warehouse_mcp\.py|test_warehouse\.py|checkpoint\.sh|README\.md|\.gitignore|ui/(index\.html|sw\.js|manifest\.webmanifest)|mobile/(studex_phone_models\.py|test_phone_models\.py|ORCA-HANDOFF\.md))$'
while IFS= read -r path; do [[ -z "$path" ]] && continue; [[ "$path" =~ $allowed ]] || { echo "Unexpected path; refusing."; exit 2; }; done < <(git log --format= --name-only "origin/$branch"..HEAD)
(cd agent-warehouse && python3 -m unittest -v test_warehouse)
(cd agent-warehouse/mobile && python3 -m unittest -v test_phone_models)
git push origin "HEAD:refs/heads/$branch"
