import assert from 'node:assert/strict';
import os from 'node:os';
import test from 'node:test';
import { runNativeCommand } from './native-command.mjs';

test('reports a failing subprocess with readable streams and its exit code', () => {
  const cwd = os.tmpdir();
  const args = ['-e', 'console.log("output"); console.error("failure"); process.exit(7)'];
  assert.throws(
    () => runNativeCommand(process.execPath, args, { cwd, stage: 'C CTest (Release)' }),
    (error) => {
      assert.equal(error.exitStatus, 7);
      for (const detail of [
        'C CTest (Release)', JSON.stringify(process.execPath), JSON.stringify(args), cwd,
        'Exit status: 7', 'stdout:\noutput', 'stderr:\nfailure',
      ]) {
        assert.ok(error.message.includes(detail), detail);
      }
      assert.doesNotMatch(error.message, /<Buffer|Uint8Array/);
      return true;
    },
  );
});
