/* Local WordPress with the theme and plugin mounted: node scripts/serve.mjs [port] [--login] [--check <php file>] */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve( import.meta.dirname, '..' );
const args = process.argv.slice( 2 );
const port = args.find( ( a ) => /^\d+$/.test( a ) ) || '9400';
const check = args.includes( '--check' ) ? args[ args.indexOf( '--check' ) + 1 ] : null;
const out = path.join( root, 'qa-output' );
mkdirSync( out, { recursive: true } );

const steps = [
	{ step: 'activateTheme', themeFolderName: 'suscipio' },
	{ step: 'activatePlugin', pluginPath: 'suscipio-site/suscipio-site.php' },
	{ step: 'runPHP', code: `<?php ${ args.includes( '--login' ) ? "define( 'SUSCIPIO_LOCAL_LOGIN', true ); " : '' }require '/setup/setup.php';` },
];
if ( check ) {
	steps.unshift( { step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_DISPLAY: true, WP_DISABLE_FATAL_ERROR_HANDLER: true } } );
	steps.push( { step: 'runPHP', code: `<?php require '/tests/${ path.basename( check ) }';` } );
}
const blueprint = path.join( out, `blueprint-${ port }${ check ? '-check' : '' }.json` );
writeFileSync( blueprint, JSON.stringify( { landingPage: '/', steps } ) );

const cli = path.join( root, 'node_modules/@wp-playground/cli/wp-playground.js' );
const mounts = { 'theme/suscipio': '/wordpress/wp-content/themes/suscipio', media: '/wordpress/wp-content/themes/suscipio/assets/film/media', 'plugin/suscipio-site': '/wordpress/wp-content/plugins/suscipio-site', playground: '/setup', tests: '/tests', 'qa-output': '/out' };
const child = spawn( process.execPath, [
	cli, check ? 'run-blueprint' : 'server',
	...( check ? [] : [ `--port=${ port }` ] ),
	...( args.includes( '--login' ) ? [ '--login' ] : [] ),
	'--wp=https://downloads.wordpress.org/release/wordpress-7.2.zip', '--php=8.3', `--blueprint=${ blueprint }`,
	...Object.entries( mounts ).map( ( [ from, to ] ) => `--mount=${ path.join( root, from ) }:${ to }` ),
], { stdio: 'inherit' } );
child.on( 'exit', ( code ) => process.exit( code ?? 1 ) );
for ( const signal of [ 'SIGINT', 'SIGTERM' ] ) {
	process.on( signal, () => child.kill( signal ) );
}
