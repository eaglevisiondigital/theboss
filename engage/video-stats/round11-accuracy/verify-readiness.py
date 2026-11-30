"""Compare the Round 11 reissue against the exact pack attested by Round 10."""
import pathlib
import subprocess
import sys

SOURCE = 'aec8d64a1e8d0775b54094e0b4d671a3f03aae1a'
SOURCE_DIR = 'engage/video-stats/r6-readiness'
FRAMING_COMMIT = 'fc8c12b9876b2e750bf62cef0e0003922cbcf6cf'
FRAMING_PATH = 'engage/video-stats/round11-autonomy/framing-amendment.md'
INTAKE = 'intake-for-david.md'


def git(*args):
    return subprocess.check_output(['git', *args])


def main():
    pack = pathlib.Path(sys.argv[1])
    source_listing = git('ls-tree', '-r', '--name-only', SOURCE, '--', SOURCE_DIR)
    source_paths = {
        line.removeprefix(f'{SOURCE_DIR}/')
        for line in source_listing.decode().splitlines()
    }
    pack_paths = {
        str(path.relative_to(pack)) for path in pack.rglob('*') if path.is_file()
    }
    assert source_paths == pack_paths, (source_paths - pack_paths, pack_paths - source_paths)

    quote, = (
        line.removeprefix(b'> ')
        for line in git('show', f'{FRAMING_COMMIT}:{FRAMING_PATH}').splitlines()
        if line.startswith(b'> ')
    )
    amendment = b'- **Framing amendment (David-supplied product direction).**\n  > ' + quote + b'\n'
    source_anchor = b'  original recording.\n'
    print(f'Source tree {SOURCE}:{SOURCE_DIR}')
    print(f'Framing authority {FRAMING_COMMIT}:{FRAMING_PATH}')
    print('Source blob                              Reissued blob                            Path')
    for relative in sorted(source_paths):
        source_path = f'{SOURCE}:{SOURCE_DIR}/{relative}'
        old = git('show', source_path)
        new = (pack / relative).read_bytes()
        if relative == INTAKE:
            assert old.count(source_anchor) == 1
            assert new == old.replace(source_anchor, source_anchor + amendment)
        else:
            assert old == new, relative
        old_blob = git('rev-parse', source_path).decode().strip()
        new_blob = git('hash-object', str(pack / relative)).decode().strip()
        print(old_blob, new_blob, relative)
    print('Verified sole difference in intake-for-david.md:')
    print(amendment.decode(), end='')


if __name__ == '__main__':
    main()
