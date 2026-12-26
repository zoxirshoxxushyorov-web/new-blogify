import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, path: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    api(path)
      .then((data) => active && setState({ data, error: null, path }))
      .catch((error) => active && setState({ data: null, error, path }));
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading = state.path !== path;
  return { data: loading ? null : state.data, error: loading ? null : state.error, loading, reload };
}
