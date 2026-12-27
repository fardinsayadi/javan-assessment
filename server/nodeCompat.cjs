// Node.js 24 can fail to resolve os.userInfo() on some Windows installations.
// tsx only needs a stable numeric identity for its temporary cache directory.
if (process.platform === 'win32' && typeof process.geteuid !== 'function') {
  process.geteuid = () => 0;
}
