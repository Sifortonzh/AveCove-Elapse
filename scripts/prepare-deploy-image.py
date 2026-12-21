#!/usr/bin/env python3
"""Convert a Docker save archive into a verified, stable-path layer directory.

Uncompressed layers retain their original diff IDs. Stable numbered paths let
rsync transfer only changed blocks (including when the layer digest changes).
The standard Docker manifest and exact config reconstruct the original image.
"""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile


def prepare(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=False)
    (destination / "layers").mkdir()
    with tarfile.open(archive, "r:*") as source:
        def member(name: str):
            entry = source.getmember(name)
            if not entry.isfile():
                raise ValueError(f"Not a regular archive file: {name}")
            return source.extractfile(entry)

        manifest = json.load(member("manifest.json"))
        if len(manifest) != 1:
            raise ValueError("Expected exactly one image")
        record = manifest[0]
        config = member(record["Config"]).read()
        diff_ids = json.loads(config)["rootfs"]["diff_ids"]
        if len(diff_ids) != len(record["Layers"]):
            raise ValueError("Layer count mismatch")
        (destination / "config.json").write_bytes(config)
        paths = []
        for index, (name, expected) in enumerate(zip(record["Layers"], diff_ids)):
            path = f"layers/{index:03d}.tar"
            paths.append(path)
            with io.BufferedReader(member(name)) as raw, (destination / path).open("wb") as output:
                stream = gzip.GzipFile(fileobj=raw) if raw.peek(2)[:2] == b"\x1f\x8b" else raw
                digest = hashlib.sha256()
                while chunk := stream.read(1024 * 1024):
                    digest.update(chunk)
                    output.write(chunk)
                if "sha256:" + digest.hexdigest() != expected:
                    raise ValueError(f"Layer {index} diff ID mismatch")
        (destination / "manifest.json").write_text(json.dumps([{
            "Config": "config.json", "RepoTags": record["RepoTags"], "Layers": paths
        }]), encoding="utf-8")
        print(f"Prepared {len(paths)} verified layers, {sum((destination / p).stat().st_size for p in paths)} bytes")


def verify(destination: Path) -> None:
    manifest = json.loads((destination / "manifest.json").read_text())
    if len(manifest) != 1 or manifest[0]["Config"] != "config.json":
        raise ValueError("Unexpected manifest")
    diff_ids = json.loads((destination / "config.json").read_bytes())["rootfs"]["diff_ids"]
    paths = manifest[0]["Layers"]
    if paths != [f"layers/{i:03d}.tar" for i in range(len(diff_ids))]:
        raise ValueError("Unexpected layer paths")
    for name, expected in zip(paths, diff_ids):
        with (destination / name).open("rb") as source:
            digest = hashlib.sha256()
            while chunk := source.read(1024 * 1024):
                digest.update(chunk)
            if "sha256:" + digest.hexdigest() != expected:
                raise ValueError(f"Corrupt layer: {name}")
    print(f"Verified {len(paths)} layers")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("destination", type=Path)
    parser.add_argument("--archive", type=Path)
    args = parser.parse_args()
    if args.archive:
        prepare(args.archive, args.destination)
    else:
        verify(args.destination)
