import type {WebLink as PbWebLink} from "src/model/webLink_pb.ts";
import type {WebLink} from "@/room/weblink/types";
const n = (v: bigint | number) => Number(v)
export function linkFromPb(l: PbWebLink): WebLink {
    return {
        id: l.id,
        title: l.title,
        url: l.url,
        description: l.description || undefined,
        addedBy: l.addedBy,
        addedAt: n(l.addedAt),
        clicks: l.clicks
    }
}