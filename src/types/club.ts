// /types/club.ts

export type Club = {
    id: string;          // Firestore document ID
    name: string;        // Club name (e.g., "Padel Arena")
    location: string;        // City location (e.g., "Timișoara")
    address?: string;    // Optional address
    isActive: boolean;   // Can be used to hide inactive clubs
    createdAt: Date;     // Timestamp for sorting or admin logs
    clubLogo?: string;   // Optional logo URL
};
  