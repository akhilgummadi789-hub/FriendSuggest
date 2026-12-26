
import json
import matplotlib.pyplot as plt

# Load saved benchmark results
with open("benchmark_results.json", "r") as file:
    results = json.load(file)

users = [str(item["users"]) for item in results]

# Chart 1: Execution time
naive_times = [item["naive_avg_ms"] for item in results]
optimized_times = [item["optimized_avg_ms"] for item in results]

plt.figure(figsize=(10, 6))
plt.plot(users, naive_times, marker="o", label="Naive")
plt.plot(users, optimized_times, marker="o", label="Optimized")
plt.xlabel("Number of Users")
plt.ylabel("Average Execution Time (ms)")
plt.title("Naive vs Optimized Recommendation Latency")
plt.legend()
plt.grid(True)
plt.tight_layout()
plt.savefig("latency_comparison.png", dpi=300)
plt.close()

# Chart 2: Peak additional Python memory
naive_memory = [
    item["naive_avg_peak_memory_kb"] for item in results
]
optimized_memory = [
    item["optimized_avg_peak_memory_kb"] for item in results
]

plt.figure(figsize=(10, 6))
plt.plot(users, naive_memory, marker="o", label="Naive")
plt.plot(users, optimized_memory, marker="o", label="Optimized")
plt.xlabel("Number of Users")
plt.ylabel("Peak Additional Python Memory (KB)")
plt.title("Naive vs Optimized Memory Usage")
plt.legend()
plt.grid(True)
plt.tight_layout()
plt.savefig("memory_comparison.png", dpi=300)
plt.close()

# Chart 3: Work examined
naive_work = [
    item["naive_avg_users_examined"] for item in results
]
optimized_work = [
    item["optimized_avg_entries_examined"] for item in results
]

plt.figure(figsize=(10, 6))
plt.plot(users, naive_work, marker="o", label="Naive users examined")
plt.plot(users, optimized_work, marker="o", label="Optimized entries examined")
plt.xlabel("Number of Users")
plt.ylabel("Average Items Examined")
plt.title("Naive vs Optimized Search Work")
plt.legend()
plt.grid(True)
plt.tight_layout()
plt.savefig("work_comparison.png", dpi=300)
plt.close()

print("All three charts generated successfully!")
print("1. latency_comparison.png")
print("2. memory_comparison.png")
print("3. work_comparison.png")
