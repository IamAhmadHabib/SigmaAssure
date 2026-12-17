@echo off
setlocal
cd /d "%~dp0" || goto setup
if not exist "backend\.venv\Scripts\python.exe" goto setup
"backend\.venv\Scripts\python.exe" -B -u -c "import pathlib, sys; file = pathlib.Path(sys.argv[1]); source = file.read_text(encoding='utf-8').split('\n# Python test menu\n', 1)[1]; exec(compile(source, str(file), 'exec'))" "%~f0"
if errorlevel 1 goto failed
exit /b 0

:setup
echo The SigmaAssure Python environment is missing. See the project README.
:failed
pause
exit /b 1

# Python test menu
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


TEST_PREFIX = "backend.tests."
FORMAL_TESTS = TEST_PREFIX + "test_formal_relationships."
TIMEOUT_TEST = FORMAL_TESTS + "FormalSemanticsTests.test_expired_budget_returns_unresolved_queries"
SHORTCUTS = {
    "1": ("Formal comparison and saved evidence", FORMAL_TESTS
          + "FormalRoutesTests.test_comparison_persists_exact_revision_witnesses"),
    "2": ("Chainsaw comparison on recorded events", TEST_PREFIX
          + "test_detection_runs.DetectionRunTests.test_real_matcher_retains_exact_bytes_and_compares_saved_revisions"),
    "3": ("Lab evidence survives a restart", TEST_PREFIX
          + "test_lab_runs.LabRunTests.test_original_and_current_records_round_trip_across_restart"),
    "4": ("Show timeout handling", TIMEOUT_TEST),
}


def list_cases(suite):
    for test in suite:
        if isinstance(test, unittest.TestSuite):
            yield from list_cases(test)
        else:
            yield test.id()


def discover_groups():
    loader = unittest.TestLoader()
    suite = loader.discover("backend/tests")
    if loader.errors:
        raise RuntimeError("Test discovery failed.\n" + "\n".join(loader.errors))
    groups = {}
    for identifier in list_cases(suite):
        module = identifier.split(".", 1)[0]
        group = module.removeprefix("test_").replace("_", " ").capitalize()
        groups.setdefault(group, []).append(TEST_PREFIX + identifier)
    if not groups:
        raise RuntimeError("No backend tests were found.")
    return groups


def numbered_choice(prompt, entries):
    choices = {str(number): entry for number, entry in enumerate(entries, 1)}
    while True:
        print(f"\n{prompt}")
        for number, (label, _) in choices.items():
            print(f"  {number}. {label}")
        print("  0. Back")
        choice = input("> ").strip()
        if choice == "0":
            return None
        if choice in choices:
            return choices[choice][1]
        print("Choose a listed number.")


def run_tests(arguments, *, timeout_demo=False):
    if timeout_demo:
        print("\nThe test deliberately expires the solver budget.")
        print("Expected result: Unresolved, with timed-out checks and no example event.", flush=True)
    with tempfile.TemporaryDirectory(prefix="SigmaAssure-test-") as temporary:
        environment = {**os.environ, "SIGMAASSURE_DB": str(Path(temporary) / "workspace.db")}
        result = subprocess.run([sys.executable, "-B", "-m", "unittest", *arguments, "-v"], env=environment)
    if timeout_demo and result.returncode == 0:
        print("\nVerified: the comparison returned Unresolved and reported no example event.")
    input("\nPress Enter to return to the menu. ")


def browse(groups):
    while group := numbered_choice("Choose a test group", ((name, name) for name in groups)):
        tests = [(name.rsplit(".", 1)[-1].removeprefix("test_").replace("_", " "), name)
                 for name in groups[group]]
        if selected := numbered_choice(group, tests):
            run_tests([selected], timeout_demo=selected == TIMEOUT_TEST)


def main():
    with tempfile.TemporaryDirectory(prefix="SigmaAssure-test-menu-") as temporary:
        os.environ["SIGMAASSURE_DB"] = str(Path(temporary) / "workspace.db")
        groups = discover_groups()
        count = sum(map(len, groups.values()))
        while True:
            print("\nSigmaAssure presentation tests")
            for number, (label, _) in SHORTCUTS.items():
                print(f"  {number}. {label}")
            print("  5. Browse individual tests")
            print(f"  6. Run full backend suite ({count} test methods)")
            print("  Q. Quit")
            choice = input("> ").strip().lower()
            if choice == "q":
                return
            if choice in SHORTCUTS:
                _, selected = SHORTCUTS[choice]
                run_tests([selected], timeout_demo=selected == TIMEOUT_TEST)
            elif choice == "5":
                browse(groups)
            elif choice == "6":
                run_tests(["discover", "-s", "backend/tests"])
            else:
                print("Choose 1-6 or Q.")


try:
    main()
except (EOFError, KeyboardInterrupt):
    pass
except (OSError, RuntimeError) as error:
    raise SystemExit(str(error)) from error
