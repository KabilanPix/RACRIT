export interface RelayClub {
  id: number;
  clubName: string;
  country: string;
  city: string;
  contactName?: string;
  contactEmail?: string;
  activityDate: string;
  saplingsCount: number;
  photos: string[];
  description?: string | null;
  nominatedBy: string;
  nextNominee?: string | null;
  coordinateWithTeam?: boolean;
  socialHandle?: string | null;
  status: "pending" | "verified" | "rejected";
  nodeId: number | null;
  createdAt: string;
}

export const HOST_CLUB: RelayClub = {
  id: 0,
  clubName: "Rotaract Club of Rajalakshmi Institute of Technology",
  country: "India",
  city: "Chennai, Tamil Nadu",
  activityDate: "2026-07-01",
  saplingsCount: 150,
  photos: [],
  description:
    "Host club kicking off the Roots Across Borders Global Green Service Relay from Chennai, India.",
  nominatedBy: "Host Club (Relay Origin)",
  nextNominee: "International Rotaract Partners",
  socialHandle: "@racrit",
  status: "verified",
  nodeId: 0,
  createdAt: "2026-07-01T00:00:00.000Z",
};
