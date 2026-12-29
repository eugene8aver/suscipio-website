/* Runs live-mode.php inside a throwaway WordPress and prints the outcome. */
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve( import.meta.dirname, '..' );
const report = path.join( root, 'qa-output/live-mode.json' );
rmSync( report, { force: true } );
const run = spawnSync( process.execPath, [ path.join( root, 'scripts/serve.mjs' ), '9499', '--check', 'live-mode.php' ], { encoding: 'utf8', timeout: 150_000 } );
let results;
try {
	results = JSON.parse( readFileSync( report, 'utf8' ) );
} catch {
	console.error( ( run.stdout + run.stderr ).slice( -3000 ) );
	process.exit( 1 );
}
results.forEach( ( r ) => console.log( r.ok ? 'ok  ' : 'FAIL', r.name, r.ok ? '' : JSON.stringify( r.detail ) ) );
const failed = results.filter( ( r ) => ! r.ok ).length;
console.log( `${ results.length - failed } passed, ${ failed } failed` );
process.exit( failed ? 1 : 0 );
