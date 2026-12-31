#!/usr/bin/env bash
set -euo pipefail

if ffmpeg -version >/dev/null 2>&1; then
  exit 0
fi

# Bound network operations only. Never interrupt dpkg while it is installing.
apt_options=(-o Acquire::Retries=1 -o Acquire::Languages=none)
download() {
  sudo timeout 45s apt-get "${apt_options[@]}" update --error-on=any &&
    sudo timeout 75s apt-get "${apt_options[@]}" install --yes --no-install-recommends --download-only ffmpeg
}

if ! download; then
  echo "::warning::Runner mirror stalled or failed. Retrying with the official Ubuntu archive."
  # Keep the runner's system sources and other jobs' repository settings intact.
  . /etc/os-release
  sources=$(mktemp --suffix=.list)
  trap 'rm -f "$sources"' EXIT
  for suite in "$VERSION_CODENAME" "$VERSION_CODENAME-updates" "$VERSION_CODENAME-security"; do
    echo "deb [signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] https://archive.ubuntu.com/ubuntu $suite main universe"
  done > "$sources"
  apt_options+=(-o "Dir::Etc::sourcelist=$sources" -o Dir::Etc::sourceparts=- -o APT::Get::List-Cleanup=0)
  download
fi

sudo apt-get "${apt_options[@]}" install --yes --no-install-recommends --no-download ffmpeg
ffmpeg -version
