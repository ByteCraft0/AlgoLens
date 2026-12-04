import { spawnSync } from 'node:child_process';

export function runNativeCommand(command, args, { cwd, stage, env, showOutput = false }) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    const error = new Error([
      `Verification stage: ${stage}`,
      `Command: ${JSON.stringify(command)}`,
      `Arguments: ${JSON.stringify(args)}`,
      `Working directory: ${cwd}`,
      `Exit status: ${result.status ?? 'unavailable'}`,
      result.signal && `Signal: ${result.signal}`,
      result.error && `Process error: ${result.error.message}`,
      `stdout:\n${result.stdout || '(empty)'}`,
      `stderr:\n${result.stderr || '(empty)'}`,
    ].filter(Boolean).join('\n'));
    error.exitStatus = result.status || 1;
    throw error;
  }
  if (showOutput) {
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
  }
  return result.stdout;
}
