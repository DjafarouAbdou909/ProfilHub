export interface Profile {
  full_name: string;
  poste: string;
  ecole: string;
  localisation: string;
  bio: string;
  email_contact: string;
  telephone_contact: string;
  linkedin: string;
  github: string;
  portfolio: string;
  display_name: string;
  initials: string;
  completion_percent: number;
  photo_url: string | null;
  has_cv: boolean;
  cv_url: string | null;
  updated_at: string;
}

export type ProfileFields = Pick<
  Profile,
  'full_name' | 'poste' | 'ecole' | 'localisation' | 'bio' | 'email_contact' | 'telephone_contact' | 'linkedin' | 'github' | 'portfolio'
>;

export interface Me {
  username: string;
  email: string;
  email_verified: boolean;
  is_superuser: boolean;
  date_joined: string;
  unread_notifications: number;
  profile_url: string;
  qr_target_url: string;
  urls: {
    qr_image: string;
    qr_png: string;
    qr_svg: string;
  };
  profile: Profile;
}

export type ScanSource = 'qr' | 'direct' | 'event';

export interface Stats {
  total: number;
  aujourd_hui: number;
  semaine: number;
  mois: number;
  par_source: Record<ScanSource, number>;
  derniers: { source: ScanSource; event: string; created_at: string }[];
  scans_par_jour: { date: string; count: number }[];
  qr_par_jour: { date: string; count: number }[];
  event_par_jour: { date: string; count: number }[];
}

export interface Visitor {
  id: number;
  nom: string;
  telephone: string;
  telephone_wa: string;
  email: string | null;
  message: string;
  created_at: string;
}

export interface VisitorsResponse {
  counts: { total: number; avec_email: number; semaine: number };
  results: Visitor[];
}

export interface Notification {
  id: number;
  type: 'scan' | 'inscription' | 'cv';
  message: string;
  lu: boolean;
  created_at: string;
}

export type FieldErrors = Record<string, { message: string; code: string }[]>;

export interface Session {
  authenticated: boolean;
  user: Me | null;
}

export interface AdminOverview {
  users: { total: number; week: number; month: number; with_cv: number };
  visits: { total: number; week: number; today: number };
  signups_per_day: { date: string; count: number }[];
  recent_users: { id: number; username: string; date_joined: string; has_cv: boolean }[];
  top_profiles: { id: number; username: string; visits: number }[];
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login: string | null;
  profile_url: string;
  visits: number;
  visitors: number;
  profile: Profile | null;
}
