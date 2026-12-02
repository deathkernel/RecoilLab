const BASE=(process.env.NEXT_PUBLIC_API_BASE_URL||"http://127.0.0.1:8000/api/v1").replace(/\/$/,"");
export type AdminUser={id:number;email:string;full_name:string;role:string};
export type AdminSource={id:number;source_type:string;title:string;author?:string|null;publisher?:string|null;published_year?:number|null;url?:string|null;isbn_or_identifier?:string|null};
export type AdminFirearm={id:number;name:string;slug:string;publication_status:string;updated_at:string;category_id?:number|null;manufacturer_id?:number|null;country_id?:number|null;designer_ids?:number[];cartridge_ids?:number[];designers?:Array<{id:number;name:string;slug:string}>;cartridges?:AdminCartridge[];variants?:AdminVariant[];summary?:string|null;historical_background?:string|null;technical_overview?:string|null;development_history?:string|null;service_history?:string|null;production_history?:string|null;technical_data?:Array<Record<string,unknown>>;technical_features?:Array<Record<string,unknown>>;dimensions?:Array<Record<string,unknown>>;dimension_diagram_url?:string|null;dimension_diagram_alt?:string|null;introduction_year?:number|null;operating_mechanism?:string|null;action_type?:string|null;assertions?:Array<{id:number;claim_text:string;verification_status:string;confidence:string;source:{title:string}}> ;media_assets?:Array<{id:number;title:string;review_status:string;license_name?:string|null;creator?:string|null;rights_holder?:string|null;source_url?:string|null;attribution?:string|null}>;revisions?:Array<{id:number;action:string;created_at:string}>};
export type LoginResult={access_token:string;token_type:string;expires_in:number;user:AdminUser};
async function call<T>(path:string,token:string,init:RequestInit={}):Promise<T>{const r=await fetch(BASE+"/admin"+path,{...init,headers:{...(init.body?{"Content-Type":"application/json"}:{}),Authorization:"Bearer "+token,...init.headers},cache:"no-store"});const data=await r.json().catch(()=>({detail:"Request failed"}));if(!r.ok)throw new Error(data.detail||"Request failed ("+r.status+")");return data as T}
export async function login(email:string,password:string):Promise<LoginResult>{const r=await fetch(BASE+"/admin/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"});const d=await r.json().catch(()=>({detail:"Login failed"}));if(!r.ok)throw new Error(d.detail||"Login failed");return d as LoginResult}
export const me=(t:string)=>call<AdminUser>("/auth/me",t);
export const firearms=(t:string)=>call<AdminFirearm[]>("/firearms?limit=2500",t);
export const firearm=(t:string,id:number)=>call<AdminFirearm>("/firearms/"+id,t);
export const createFirearm=(t:string,d:Record<string,unknown>)=>call<AdminFirearm>("/firearms",t,{method:"POST",body:JSON.stringify(d)});
export const updateFirearm=(t:string,id:number,d:Record<string,unknown>)=>call<AdminFirearm>("/firearms/"+id,t,{method:"PATCH",body:JSON.stringify(d)});
export const submitReview=(t:string,id:number)=>call<AdminFirearm>("/firearms/"+id+"/submit-review",t,{method:"POST"});
export const publish=(t:string,id:number)=>call<AdminFirearm>("/firearms/"+id+"/publish",t,{method:"POST"});
export const archive=(t:string,id:number)=>call<AdminFirearm>("/firearms/"+id+"/archive",t,{method:"POST"});
export const sources=(t:string)=>call<AdminSource[]>("/sources",t);
export const createSource=(t:string,d:Record<string,unknown>)=>call<AdminSource>("/sources",t,{method:"POST",body:JSON.stringify(d)});
export const addClaim=(t:string,id:number,d:Record<string,unknown>)=>call<unknown>("/firearms/"+id+"/assertions",t,{method:"POST",body:JSON.stringify(d)});
export const reviewClaim=(t:string,id:number,d:Record<string,unknown>)=>call<unknown>("/assertions/"+id,t,{method:"PATCH",body:JSON.stringify(d)});
export const createMedia=(t:string,id:number,d:Record<string,unknown>)=>call<unknown>("/firearms/"+id+"/media",t,{method:"POST",body:JSON.stringify(d)});
export const reviewMedia=(t:string,id:number,d:Record<string,unknown>)=>call<unknown>("/media/"+id,t,{method:"PATCH",body:JSON.stringify(d)});

export type AdminCountry={id:number;name:string;code?:string|null};
export type AdminCategory={id:number;name:string;slug:string;description?:string|null;parent_id?:number|null};
export type AdminManufacturer={id:number;name:string;slug:string;country_id?:number|null;founded_year?:number|null;dissolved_year?:number|null;description?:string|null;historical_background?:string|null;website_url?:string|null};
export type AdminDesigner={id:number;name:string;slug:string;country_id?:number|null;birth_year?:number|null;death_year?:number|null;biography?:string|null};
export async function countries():Promise<AdminCountry[]>{const r=await fetch(BASE+"/catalog/countries",{cache:"no-store"});if(!r.ok)throw new Error("Unable to load country list");return r.json() as Promise<AdminCountry[]>}
export async function categories():Promise<AdminCategory[]>{const r=await fetch(BASE+"/catalog/categories",{cache:"no-store"});if(!r.ok)throw new Error("Unable to load category list");return r.json() as Promise<AdminCategory[]>}
export const manufacturers=(t:string)=>call<AdminManufacturer[]>("/manufacturers?limit=500",t);
export const createManufacturer=(t:string,d:Record<string,unknown>)=>call<AdminManufacturer>("/manufacturers",t,{method:"POST",body:JSON.stringify(d)});
export const updateManufacturer=(t:string,id:number,d:Record<string,unknown>)=>call<AdminManufacturer>("/manufacturers/"+id,t,{method:"PATCH",body:JSON.stringify(d)});
export const designers=(t:string)=>call<AdminDesigner[]>("/designers?limit=500",t);
export const createDesigner=(t:string,d:Record<string,unknown>)=>call<AdminDesigner>("/designers",t,{method:"POST",body:JSON.stringify(d)});
export const updateDesigner=(t:string,id:number,d:Record<string,unknown>)=>call<AdminDesigner>("/designers/"+id,t,{method:"PATCH",body:JSON.stringify(d)});



export type AdminCartridge = {
 id:number; name:string; designation?:string|null; introduction_year?:number|null;
 historical_notes?:string|null; source_ids:number[]; sources:AdminSource[];
};
export type AdminVariant = {
 id:number; firearm_id:number; name:string; slug:string; introduction_year?:number|null;
 production_start_year?:number|null; production_end_year?:number|null; description?:string|null;
 source_ids:number[]; sources:AdminSource[];
};
export const cartridges=(t:string)=>call<AdminCartridge[]>("/cartridges?limit=500",t);
export const createCartridge=(t:string,d:Record<string,unknown>)=>call<AdminCartridge>("/cartridges",t,{method:"POST",body:JSON.stringify(d)});
export const updateCartridge=(t:string,id:number,d:Record<string,unknown>)=>call<AdminCartridge>("/cartridges/"+id,t,{method:"PATCH",body:JSON.stringify(d)});
export const createVariant=(t:string,firearmId:number,d:Record<string,unknown>)=>call<AdminVariant>("/firearms/"+firearmId+"/variants",t,{method:"POST",body:JSON.stringify(d)});
export const updateVariant=(t:string,firearmId:number,variantId:number,d:Record<string,unknown>)=>call<AdminVariant>("/firearms/"+firearmId+"/variants/"+variantId,t,{method:"PATCH",body:JSON.stringify(d)});


export type AdminHistoricalEvent = {
  id: number;
  title: string;
  date_precision: "exact_day" | "year_only" | "approximate" | "disputed";
  event_date?: string | null;
  year?: number | null;
  date_display?: string | null;
  description?: string | null;
  editorial_notes?: string | null;
  firearm_ids: number[];
  source_ids: number[];
  sources: AdminSource[];
  created_at?: string | null;
  updated_at?: string | null;
};
export const historicalEvents=(t:string)=>call<AdminHistoricalEvent[]>("/historical-events?limit=500",t);
export const createHistoricalEvent=(t:string,d:Record<string,unknown>)=>call<AdminHistoricalEvent>("/historical-events",t,{method:"POST",body:JSON.stringify(d)});
export const updateHistoricalEvent=(t:string,id:number,d:Record<string,unknown>)=>call<AdminHistoricalEvent>("/historical-events/"+id,t,{method:"PATCH",body:JSON.stringify(d)});

export type JsonImportRow = { row: number; name: string; slug: string; status: "valid" | "duplicate" | "invalid" | "warning"; messages: string[] };
export type JsonImportPreview = {
  dataset_id: string; total: number; valid: number; duplicates: number; invalid: number;
  rows: JsonImportRow[]; warnings?: string[]; can_import: boolean;
};
export type JsonImportResult = {
  dataset_id: string; imported_count: number; skipped_count: number;
  records: Array<{ id: number; name: string; slug: string }>; publication_status: "draft";
};
export const previewJsonImport = (t: string, payload: unknown) =>
  call<JsonImportPreview>("/json-import/preview", t, { method: "POST", body: JSON.stringify(payload) });
export const commitJsonImport = (t: string, payload: unknown) =>
  call<JsonImportResult>("/json-import/commit", t, { method: "POST", body: JSON.stringify(payload) });


export type JsonEnrichmentChange = {
  field: string;
  existing_value: unknown;
  incoming_value: unknown;
  action: "fill_missing" | "stage_for_review" | "preserve_conflict" | "already_present" | "link_source" | "missing_source_url";
};
export type JsonEnrichmentRow = {
  row: number;
  name: string;
  slug: string;
  status: "enrichable" | "unchanged" | "not_found" | "duplicate";
  changes: JsonEnrichmentChange[];
  messages: string[];
};
export type JsonEnrichmentPreview = {
  dataset_id: string;
  total: number;
  matched: number;
  enrichable: number;
  unchanged: number;
  not_found: number;
  fields_to_add: number;
  conflicts: number;
  rows: JsonEnrichmentRow[];
  can_enrich: boolean;
};
export type JsonEnrichmentResult = {
  dataset_id: string;
  updated_count: number;
  unchanged_count: number;
  fields_added: number;
  conflicts_preserved: number;
  staged_for_review: number;
  sources_linked: number;
  records: Array<{ id: number; name: string; slug: string }>;
  publication_status: "unchanged";
};
export const previewJsonEnrichment = (t: string, payload: unknown) =>
  call<JsonEnrichmentPreview>("/json-import/enrichment/preview", t, { method: "POST", body: JSON.stringify(payload) });
export const commitJsonEnrichment = (t: string, payload: unknown) =>
  call<JsonEnrichmentResult>("/json-import/enrichment/commit", t, { method: "POST", body: JSON.stringify(payload) });
