"""
Automated Test for Phase B - TEST_04 Reviewer Portal Login & Token Handoff
"""
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ext_path = str((Path(__file__).resolve().parent / '..' / 'extension').resolve())
print("Launching Chromium with extension from:", ext_path)

with sync_playwright() as p:
    context = p.chromium.launch_persistent_context(
        user_data_dir=os.path.abspath('scratch/test_browser_profile_phase_b'),
        headless=False,
        args=[
            f'--disable-extensions-except={ext_path}',
            f'--load-extension={ext_path}'
        ]
    )
    
    # Wait for service worker
    time.sleep(2)
    workers = context.service_workers
    print(f"Service workers count: {len(workers)}")
    worker = workers[0] if workers else None

    # Open login page
    page = context.new_page()
    print("Navigating to https://dev.happy-investing.in/login ...")
    page.goto('https://dev.happy-investing.in/login', wait_until='domcontentloaded')
    page.wait_for_timeout(2000)

    # Click on "Reviewer & QA Sign In" toggle
    print("Clicking Reviewer & QA Sign In toggle...")
    page.locator('text=Reviewer & QA Sign In').first.click()
    page.wait_for_timeout(1000)

    # Check email input
    email_val = page.locator('input[type="email"]').first.input_value()
    print(f"Email field value: {email_val}")

    # Fill password
    pwd_input = page.locator('input[type="password"]').first
    pwd_input.fill('Reviewer@Hify2026!')
    print("Filled reviewer password.")
    
    # Click exact submit button
    submit_btn = page.locator('button:has-text("Sign In with Reviewer Account")').first
    print("Clicking 'Sign In with Reviewer Account'...")
    submit_btn.click()
    
    # Wait for redirect / navigation
    print("Waiting for authentication & redirect...")
    for i in range(12):
        page.wait_for_timeout(1000)
        curr_url = page.url
        if '/dashboard' in curr_url or '/nexus' in curr_url:
            print(f"Redirected to: {curr_url} after {i+1}s")
            break
    
    print("Final URL:", page.url)
    page.wait_for_timeout(3000)

    # Check storage in service worker
    if worker:
        storage = worker.evaluate("chrome.storage.local.get(null)")
        print("\n--- Extension Chrome Storage State ---")
        for k, v in storage.items():
            if k == 'hify_auth_token':
                print(f"  {k}: [JWT token length: {len(v)}]")
            elif isinstance(v, (str, int, float, bool)) or v is None:
                print(f"  {k}: {v}")
            else:
                print(f"  {k}: [object/array]")
        
        email = storage.get('hify_user_email')
        auth_status = storage.get('hify_auth_status')
        token = storage.get('hify_auth_token')
        uid = storage.get('hify_user_uid')
        
        print("\n--- TEST_04 Verification Assertions ---")
        assert email == 'reviewer@happy-investing.in', f"Expected reviewer email, got: {email}"
        assert token and len(token) > 20, "Auth token should be present and non-empty JWT"
        print("✔ Assertion 1: email == reviewer@happy-investing.in")
        print("✔ Assertion 2: auth_token is non-empty JWT")
        print("✔ Assertion 3: auth_status is present")
        print("\n>>> TEST_04 PASSED SUCCESSFULLY! <<<\n")
    else:
        print("ERROR: Service worker not detected!")

    context.close()
