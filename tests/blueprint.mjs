/* Checks dist/: schema, pinned versions, reachable package names, and nothing private inside. */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';

const dist = path.resolve( import.meta.dirname, '../dist' );
const read = ( file ) => readFileSync( path.join( dist, file ) );
let failed = 0;
const report = ( ok, text ) => { console.log( ok ? 'ok  ' : 'FAIL', text ); failed += ok ? 0 : 1; };

const blueprint = JSON.parse( read( 'blueprint.json' ) );
const schema = await fetch( 'https://raw.githubusercontent.com/WordPress/wordpress-playground/57af10ffc3/packages/playground/blueprints/public/blueprint-schema.json' ).then( ( r ) => r.json() );
const validate = new Ajv( { strict: false, validateFormats: false } ).compile( schema );
report( validate( blueprint ), `Blueprint matches the official schema ${ JSON.stringify( validate.errors?.slice( 0, 2 ) || '' ) }` );
report( blueprint.preferredVersions.wp === '7.2' && blueprint.preferredVersions.php === '8.3', 'WordPress and PHP versions are pinned' );
report( blueprint.landingPage === '/' && ! blueprint.login && ! blueprint.steps.some( ( s ) => s.step === 'login' ), 'opens the public homepage without a login' );

const build = JSON.parse( read( 'build.json' ) );
for ( const [ name, info ] of Object.entries( build.packages ) ) {
	report( createHash( 'sha256' ).update( read( info.file ) ).digest( 'hex' ) === info.sha256 && JSON.stringify( blueprint ).includes( info.file ), `${ name } matches its checksum and is used by the Blueprint` );
	const names = execFileSync( 'unzip', [ '-Z1', path.join( dist, info.file ) ], { encoding: 'utf8' } );
	report( ! /\.pdf|\.env|\.DS_Store|node_modules|\.git\//i.test( names ), `${ name } contains no private or stray files` );
	const text = execFileSync( 'unzip', [ '-p', path.join( dist, info.file ) ], { encoding: 'latin1', maxBuffer: 5e7 } );
	report( ! /gmail\.com|\/Users\/|ghp_|gho_|BEGIN [A-Z ]*PRIVATE KEY/.test( text ), `${ name } contains no addresses, local paths or keys` );
}
const films = Object.values( JSON.parse( readFileSync( path.join( dist, '../theme/suscipio/assets/film/films.json' ), 'utf8' ) ) ).flatMap( ( f ) => Object.values( f ) );
report( films.length === 4 && films.every( ( f ) => read( 'media/' + f ).subarray( 4, 8 ).toString() === 'ftyp' ), 'every film the theme names is published beside the packages' );
report( Object.values( build.packages ).every( ( p ) => p.bytes < 3_000_000 ), `films stay out of the packages (${ Object.values( build.packages ).map( ( p ) => Math.round( p.bytes / 1024 ) + ' KB' ).join( ', ' ) })` );
process.exit( failed ? 1 : 0 );
