import { useState, useEffect, useRef } from "react";
import { api } from "../services/api";
export default function usePosts(query, identity) {
  const [posts, setPosts] = useState([]),
    [more, setMore] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const request = useRef(0);
  async function load(before) {
    const current = ++request.current;
    setLoading(true);
    setError("");
    const params = new URLSearchParams(query);
    if (before) params.set("before", before);
    try {
      const data = await api.get("/posts", { params });
      if (current === request.current) {
        setPosts((old) => (before ? [...old, ...data.posts] : data.posts));
        setMore(data.more);
      }
    } catch (e) {
      if (current === request.current) setError(e.message);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }
  useEffect(() => {
    setPosts([]);
    setMore(false);
    if (query !== null) load();
    return () => {
      request.current++;
    };
  }, [query, identity]);
  return {
    posts,
    setPosts,
    more,
    loading,
    error,
    next: () => load(posts.at(-1)?._id),
  };
}
