import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { read_asset_representation_content } from "../../shared/api/generated/asset-library-client";

export function useAssetRepresentationContentUrl(representationId: string | undefined, enabled: boolean) {
  const content = useQuery({
    queryKey: ["asset-representations", representationId, "content", "inline"],
    queryFn: ({ signal }) => read_asset_representation_content(
      { representation_id: representationId || "", disposition: "inline" },
      { signal },
    ),
    enabled: enabled && Boolean(representationId),
    staleTime: 5 * 60_000,
  });
  const [objectUrl, setObjectUrl] = useState<string>();

  useEffect(() => {
    setObjectUrl(undefined);
    if (!content.data) return;

    const nextObjectUrl = URL.createObjectURL(content.data);
    setObjectUrl(nextObjectUrl);
    return () => URL.revokeObjectURL(nextObjectUrl);
  }, [content.data]);

  return { ...content, data: objectUrl };
}
