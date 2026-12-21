import { execFileSync } from "node:child_process";

// GitHub CLI reads the local login or the workflow's built-in GH_TOKEN.
export async function graphql(query, variables) {
  const response = execFileSync("gh", ["api", "graphql", "--input", "-"], {
    input: JSON.stringify({query, variables}), encoding: "utf8", timeout: 30_000,
    maxBuffer: 4 * 1024 * 1024,
  });
  const { data, errors } = JSON.parse(response);
  if (errors?.length) throw new Error(errors[0].message);
  return data;
}
