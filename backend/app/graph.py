class SocialGraph:
    def __init__(self):
        self.graph = {}

    def add_user(self, user_id):
        if user_id not in self.graph:
            self.graph[user_id] = set()
            
    def add_friendship(self, user_a, user_b):
        self.add_user(user_a)
        self.add_user(user_b)

        self.graph[user_a].add(user_b)
        self.graph[user_b].add(user_a)

    def get_friends(self, user_id):
        return self.graph.get(user_id, set())