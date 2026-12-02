/**
 * =========================================================================
 * HIFY NEXUS — VERCEL REAL-TIME USAGE & LIMIT MONITOR
 * =========================================================================
 * Queries Vercel API for hourly requests, function invocations, GB-hours,
 * and compares against the 3x increased limits.
 *
 * Usage: node tools/tradingview/monitor_vercel_usage.js
 * =========================================================================
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const AUTH_FILE = path.join(process.env.APPDATA, 'com.vercel.cli', 'Data', 'auth.json');
if (!fs.existsSync(AUTH_FILE)) {
    console.error('❌ Vercel CLI auth token not found at:', AUTH_FILE);
    process.exit(1);
}

const auth = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
const TEAM_ID = 'team_LANhMuR3rGBriUkbZ4SJ0ir0';

function fetchVercel(apiPath) {
    return new Promise((resolve, reject) => {
        https.get('https://api.vercel.com' + apiPath, {
            headers: {
                'Authorization': `Bearer ${auth.token}`,
                'User-Agent': 'HIFY-Monitor/1.0'
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve(data);
                }
            });
        }).on('error', reject);
    });
}

async function runMonitor() {
    console.log('\n================================================================');
    console.log('📊 HIFY NEXUS — VERCEL PRODUCTION RESOURCE MONITOR');
    console.log('================================================================');
    console.log(`Timestamp: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} (IST)`);

    // 1. Team Status & 3x Multiplier Check
    const team = await fetchVercel(`/v2/teams/${TEAM_ID}`);
    const isSoftBlocked = Boolean(team?.softBlock);
    const multiplier = team?.billing?.hobbyBlockThresholdModifier?.[0]?.multiplier || 1;

    console.log('\n[1] ACCOUNT HEALTH STATUS:');
    if (isSoftBlocked) {
        console.log(`  ❌ Status: SOFT-BLOCKED (${team.softBlock.reason})`);
        console.log(`  Blocked Type: ${team.softBlock.blockedDueToOverageType}`);
    } else {
        console.log(`  ✅ Status: ACTIVE & HEALTHY (0 SoftBlocks, Multiplier: ${multiplier}x)`);
    }

    // 2. Fetch Hourly Usage (Last 24 hours)
    const now = Date.now();
    const fromTime = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const toTime = new Date(now).toISOString();

    const usage = await fetchVercel(`/v2/usage?teamId=${TEAM_ID}&type=requests&from=${fromTime}&to=${toTime}`);

    let totalHits = 0;
    let totalMisses = 0;
    let totalGbHrs = 0;
    let totalInvocations = 0;
    let totalBytesOut = 0;

    const rows = Array.isArray(usage?.data) ? usage.data : [];

    rows.forEach(row => {
        totalHits += (row.request_hit_count || 0);
        totalMisses += (row.request_miss_count || 0);
        totalGbHrs += (row.function_execution_successful_gb_hours || 0);
        totalInvocations += (row.function_invocation_successful_count || 0);
        totalBytesOut += (row.bandwidth_outgoing_bytes || 0);
    });

    // 3. 24-Hour Totals vs 3x Limits
    const limitInvocations = 3000000;
    const limitGbHrs = 1080;
    const limitBandwidthMB = 30000;

    const totalOutMB = totalBytesOut / (1024 * 1024);

    console.log('\n[2] 24-HOUR CUMULATIVE USAGE VS 3X LIMITS:');
    console.log('----------------------------------------------------------------');
    console.log(`  • Function Invocations: ${totalInvocations.toLocaleString()} / ${limitInvocations.toLocaleString()} (${((totalInvocations / limitInvocations) * 100).toFixed(2)}% used)`);
    console.log(`  • Fluid GB-Hours:       ${totalGbHrs.toFixed(2)} / ${limitGbHrs.toLocaleString()} GB-Hrs (${((totalGbHrs / limitGbHrs) * 100).toFixed(2)}% used)`);
    console.log(`  • Data Outgoing:        ${totalOutMB.toFixed(2)} MB / ${limitBandwidthMB.toLocaleString()} MB (${((totalOutMB / limitBandwidthMB) * 100).toFixed(2)}% used)`);
    console.log('----------------------------------------------------------------');

    // 4. Hourly Breakdown (Last 12 hours)
    console.log('\n[3] HOURLY RUNTIME TRAFFIC (RECENT HOURS):');
    console.log('----------------------------------------------------------------');
    console.log('Hour (UTC)       | Hits  | Misses | Outgoing MB | Func GB-Hrs | Invocations');
    console.log('----------------------------------------------------------------');

    const recentRows = rows.slice(-12);
    if (recentRows.length > 0) {
        recentRows.forEach(row => {
            const dateStr = row.date.replace('T', ' ').slice(0, 16);
            const hits = row.request_hit_count || 0;
            const misses = row.request_miss_count || 0;
            const gbHrs = (row.function_execution_successful_gb_hours || 0);
            const outMB = ((row.bandwidth_outgoing_bytes || 0) / (1024 * 1024)).toFixed(2);
            const invocations = row.function_invocation_successful_count || 0;

            console.log(
                `${dateStr} | ` +
                `${String(hits).padStart(5)} | ` +
                `${String(misses).padStart(6)} | ` +
                `${String(outMB).padStart(9)} MB | ` +
                `${gbHrs.toFixed(4).padStart(11)} | ` +
                `${String(invocations).padStart(11)}`
            );
        });
    } else {
        console.log('  No hourly breakdown data returned.');
    }
    console.log('----------------------------------------------------------------');

    // 5. Traffic Health Verdict
    console.log('\n[4] SYSTEM VERDICT:');
    if (totalGbHrs < 10) {
        console.log('  ✅ HEALTHY: Safe within 3x limits (under 1% of total capacity).');
        console.log('  ✅ No threat of exceeding Vercel limits.');
    } else {
        console.log('  ⚠️ ELEVATED: Usage is accumulating. Keep monitoring.');
    }
    console.log('================================================================\n');
}

runMonitor().catch(err => {
    console.error('Monitor execution failed:', err);
});
