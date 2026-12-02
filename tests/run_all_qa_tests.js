/**
 * Hostile Adversarial QA Master Test Suite Runner
 * Author: Subagent Gamma
 */

const { execSync } = require('child_process');
const path = require('path');

const testScripts = [
    'test_desk_wipe_resilience.js',
    'test_single_flight_mutex.js',
    'test_tombstone_engine.js',
    'test_seat_displacement.js',
    'test_offline_grace_period.js',
    'test_dynamic_chart_push.js',
    'test_drawing_migration_pipeline.js'
];

console.log('================================================================');
console.log('🚀 RUNNING HOSTILE ADVERSARIAL QA VALIDATION SUITE (GAMMA)');
console.log('================================================================');

let totalPassed = 0;
let totalFailed = 0;
const results = [];

for (const script of testScripts) {
    const scriptPath = path.join(__dirname, script);
    console.log(`\n▶ Executing: ${script}...`);
    try {
        const output = execSync(`node "${scriptPath}"`, { encoding: 'utf8', stdio: 'pipe' });
        console.log(output.trim());
        results.push({ script, status: 'PASSED' });
        totalPassed++;
    } catch (err) {
        console.error(`❌ FAILED: ${script}`);
        console.error(err.stdout || err.message);
        results.push({ script, status: 'FAILED', error: err.message });
        totalFailed++;
    }
}

console.log('\n================================================================');
console.log('QA VALIDATION SUMMARY');
console.log('================================================================');
console.table(results);
console.log(`Total Test Suites: ${testScripts.length}`);
console.log(`Passed: ${totalPassed}`);
console.log(`Failed: ${totalFailed}`);

if (totalFailed > 0) {
    console.error('\n❌ HOSTILE QA CERTIFICATION FAILED. Critical bugs detected.');
    process.exit(1);
} else {
    console.log('\n✅ ALL HOSTILE TEST SUITES PASSED WITH ZERO FAULTS (100% CLEAN).');
    process.exit(0);
}
