const GITHUB_API_BASE = "https://api.github.com";

export const extractGithubUsername = (url = "") => {
  const match = url.match(/github\.com\/([^/]+)/i);
  return match?.[1]?.trim() || "";
};

export const fetchGithubRepos = async (username) => {
  if (!username) {
    return {
      repoCount: 0,
      active: false,
      repos: [],
    };
  }

  try {
    const response = await fetch(`${GITHUB_API_BASE}/users/${username}/repos?per_page=100&sort=updated`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    });

    if (!response.ok) {
      return { repoCount: 0, active: false, repos: [] };
    }

    const repos = await response.json();
    const normalizedRepos = repos.map((repo) => ({
      name: repo.name,
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      language: repo.language || "Unknown",
      updatedAt: repo.updated_at,
      isReal: (repo.stargazers_count || 0) > 0 || (repo.forks_count || 0) > 0 || Boolean(repo.updated_at),
    }));

    const active = normalizedRepos.some((repo) => {
      const updatedAt = repo.updatedAt ? new Date(repo.updatedAt).getTime() : 0;
      return updatedAt && Date.now() - updatedAt < 1000 * 60 * 60 * 24 * 180;
    });

    return {
      repoCount: normalizedRepos.length,
      active,
      repos: normalizedRepos,
    };
  } catch {
    return {
      repoCount: 0,
      active: false,
      repos: [],
    };
  }
};
