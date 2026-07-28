import type {
  ComfyUITemplateFixedParameter,
  ComfyUIWorkflowInputCandidate,
} from "./api/generated/application-platform-client";

export function deriveComfyTemplateFixedParameters(
  candidates: readonly ComfyUIWorkflowInputCandidate[],
  selectedInputIDs: ReadonlySet<string>,
): ComfyUITemplateFixedParameter[] {
  return candidates
    .filter(
      (candidate) =>
        (candidate.classification === "exposable" || candidate.classification === "fixed_only") &&
        !selectedInputIDs.has(comfyInputCandidateID(candidate)),
    )
    .map((candidate) => ({
      node_id: candidate.node_id,
      input_name: candidate.input_name,
      value: candidate.current_value,
    }));
}

export function comfyInputCandidateID(candidate: { node_id: string; input_name: string }) {
  return `${candidate.node_id}:${candidate.input_name}`;
}
