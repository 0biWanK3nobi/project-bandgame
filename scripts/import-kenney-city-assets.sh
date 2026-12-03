#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST_DIR="$ROOT_DIR/public/assets/city/kenney"
WORK_DIR="$(mktemp -d)"
BASE_URL="https://raw.githubusercontent.com/bill2432/kenney-2d-mirror/main/packs"

cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  else
    echo "Erro: instale sha256sum ou shasum para validar os pacotes." >&2
    exit 1
  fi
}

import_pack() {
  local pack_id="$1"
  local archive="$2"
  local expected_sha="$3"
  local archive_path="$WORK_DIR/$archive"
  local output_dir="$DEST_DIR/$pack_id"

  echo "Baixando $pack_id..."
  curl --fail --location --silent --show-error --retry 3 \
    --connect-timeout 20 "$BASE_URL/$archive" --output "$archive_path"

  local actual_sha
  actual_sha="$(sha256_file "$archive_path")"
  if [[ "$actual_sha" != "$expected_sha" ]]; then
    echo "Erro: SHA-256 divergente para $archive." >&2
    echo "Esperado: $expected_sha" >&2
    echo "Recebido: $actual_sha" >&2
    exit 1
  fi

  rm -rf "$output_dir"
  mkdir -p "$output_dir"
  unzip -q "$archive_path" -d "$output_dir"

  if ! find "$output_dir" -type f -iname '*.png' -print -quit | grep -q .; then
    echo "Erro: nenhum PNG foi encontrado em $archive." >&2
    exit 1
  fi

  if ! find "$output_dir" -type f -iname 'license*' -print -quit | grep -q .; then
    cat > "$output_dir/LICENSE-CC0.txt" <<'LICENSE'
Kenney assets distributed under Creative Commons Zero 1.0 Universal (CC0 1.0).
You may copy, modify, distribute and use these assets, including commercially.
Full license: https://creativecommons.org/publicdomain/zero/1.0/legalcode
Original creator/source: https://kenney.nl/
LICENSE
  fi

  echo "Importado: $output_dir"
}

mkdir -p "$DEST_DIR"
import_pack "tiny-town" "tiny-town.zip" "9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977"
import_pack "rpg-urban-pack" "rpg-urban-pack.zip" "4541d89d639fc7d1e905dd925e55b1c4977a41d983516228db1d57173bb9afaf"

echo
echo "Pacotes importados e verificados em: $DEST_DIR"
echo "Os arquivos foram extraídos localmente; nenhum CDN foi adicionado ao jogo."
