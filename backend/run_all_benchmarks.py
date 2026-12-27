import json

from app.benchmark import run_benchmark

datasets = [
    (1000, 3000),
    (10000, 30000),
    (50000, 200000),
    (100000, 500000),
    (500000, 2000000)
]

results = []
for index, (users, friendships) in enumerate(datasets, start=1):
    print(
        f"Starting dataset {index}/{len(datasets)}: "
        f"{users:,} users / {friendships:,} friendships",
        flush=True,
    )
    result = run_benchmark(users, friendships)
    results.append(result)

    # Persist completed datasets immediately so a later large run cannot
    # discard earlier valid measurements if the runner is interrupted.
    with open("benchmark_results.json", "w", encoding="utf-8") as file:
        json.dump(results, file, indent=4)

    print(
        f"Completed dataset {index}/{len(datasets)}; "
        f"rankings_match={result['results_match']}",
        flush=True,
    )

print("\nAll benchmark results saved to benchmark_results.json", flush=True)
