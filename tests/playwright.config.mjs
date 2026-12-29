import { defineConfig } from 'playwright/test';

/* SITE_URL: page to open. A Playground launcher is detected automatically. */
export default defineConfig( {
	testDir: '.',
	testMatch: '*.spec.mjs',
	outputDir: '../qa-output/results',
	timeout: 60_000,
	expect: { timeout: 8_000 },
	fullyParallel: false,
	workers: Number( process.env.WORKERS || 3 ),
	retries: 0,
	reporter: [ [ 'list' ], [ 'json', { outputFile: '../qa-output/results.json' } ] ],
} );
