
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

for users, friendships in datasets:
    result = run_benchmark(users, friendships)
    results.append(result)

with open("benchmark_results.json", "w") as file:
    json.dump(results, file, indent=4)

print("\nAll benchmark results saved to benchmark_results.json")
