/**
 * Database types for the Bersama Supabase schema.
 * Hand-maintained to mirror supabase/schema.sql.
 * Regenerate with `supabase gen types typescript` once the CLI is wired up.
 *
 * NOTE: rows must be `type` aliases (not `interface`) so they satisfy the
 * `Record<string, unknown>` constraint used by postgrest-js.
 */

export type TransactionType = "income" | "expense";
export type TransactionSource = "text" | "photo" | "web";
export type TransactionStatus = "pending" | "confirmed" | "cancelled";
export type IdentityProvider = "telegram" | "whatsapp";

export type Profile = {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  consent_accepted_at: string | null;
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Identity = {
  id: string;
  user_id: string;
  provider: IdentityProvider;
  external_id: string;
  username: string | null;
  created_at: string;
};

export type LinkCode = {
  id: string;
  user_id: string;
  code_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
};

export type Category = {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  is_default: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Wallet = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string | null;
  balance: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  wallet_id: string | null;
  merchant: string | null;
  description: string | null;
  occurred_at: string;
  source: TransactionSource;
  channel: IdentityProvider | null;
  status: TransactionStatus;
  source_message_id: string | null;
  raw_input: string | null;
  ai_confidence: number | null;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  period_start: string;
  period_end: string;
  created_at: string;
  updated_at: string;
};

export type MerchantRule = {
  id: string;
  user_id: string;
  merchant: string;
  merchant_normalized: string;
  category_id: string;
  created_at: string;
  updated_at: string;
};

export type UsageCounter = {
  id: string;
  user_id: string;
  day: string;
  ai_requests: number;
  updated_at: string;
};

export type ProcessedUpdate = {
  channel: IdentityProvider;
  external_update_id: string;
  processed_at: string;
};

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Timestamped = { created_at?: string; updated_at?: string };

export type Database = {
  public: {
    Tables: {
      profiles: TableDefinition<
        Profile,
        {
          id: string;
          display_name?: string | null;
          email?: string | null;
          avatar_url?: string | null;
          consent_accepted_at?: string | null;
          onboarded_at?: string | null;
        } & Timestamped,
        Partial<Omit<Profile, "id">>
      >;
      identities: TableDefinition<
        Identity,
        {
          user_id: string;
          provider: IdentityProvider;
          external_id: string;
          username?: string | null;
        } & Timestamped,
        Partial<Omit<Identity, "id">>
      >;
      link_codes: TableDefinition<
        LinkCode,
        {
          user_id: string;
          code_hash: string;
          expires_at: string;
          used_at?: string | null;
        } & Timestamped,
        Partial<Omit<LinkCode, "id">>
      >;
      categories: TableDefinition<
        Category,
        {
          user_id: string;
          name: string;
          type: TransactionType;
          icon?: string | null;
          is_default?: boolean;
          sort_order?: number;
        } & Timestamped,
        Partial<Omit<Category, "id">>
      >;
      wallets: TableDefinition<
        Wallet,
        {
          user_id: string;
          name: string;
          description?: string | null;
          icon?: string | null;
          balance?: number;
          sort_order?: number;
        } & Timestamped,
        Partial<Omit<Wallet, "id">>
      >;
      transactions: TableDefinition<
        Transaction,
        {
          user_id: string;
          type: TransactionType;
          amount: number;
          category_id?: string | null;
          wallet_id?: string | null;
          merchant?: string | null;
          description?: string | null;
          occurred_at?: string;
          source?: TransactionSource;
          channel?: IdentityProvider | null;
          status?: TransactionStatus;
          source_message_id?: string | null;
          raw_input?: string | null;
          ai_confidence?: number | null;
        } & Timestamped,
        Partial<Omit<Transaction, "id">>
      >;
      budgets: TableDefinition<
        Budget,
        {
          user_id: string;
          category_id: string;
          amount: number;
          period_start: string;
          period_end: string;
        } & Timestamped,
        Partial<Omit<Budget, "id">>
      >;
      merchant_rules: TableDefinition<
        MerchantRule,
        {
          user_id: string;
          merchant: string;
          merchant_normalized: string;
          category_id: string;
        } & Timestamped,
        Partial<Omit<MerchantRule, "id">>
      >;
      usage_counters: TableDefinition<
        UsageCounter,
        {
          user_id: string;
          day?: string;
          ai_requests?: number;
        } & Timestamped,
        Partial<Omit<UsageCounter, "id">>
      >;
      processed_updates: TableDefinition<
        ProcessedUpdate,
        {
          channel: IdentityProvider;
          external_update_id: string;
          processed_at?: string;
        },
        Partial<ProcessedUpdate>
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      transaction_type: TransactionType;
      transaction_source: TransactionSource;
      transaction_status: TransactionStatus;
      identity_provider: IdentityProvider;
    };
    CompositeTypes: Record<string, never>;
  };
};
