import { supabase } from "@/integrations/supabase/client";

const BUCKET = "module-covers";
const CONFIG_PATH = "directory-config/aliados-divulgacao.json";
const DIRECTORY_ROOT = "directory";

export type DirectoryJoinConfig = {
  videoUrl: string;
  formUrl: string;
  updatedAt?: string;
};

export type DirectoryJoinSubmission = {
  userId: string;
  fullName: string;
  email: string;
  imageUrl: string;
  updatedAt: string;
};

export const EMPTY_DIRECTORY_JOIN_CONFIG: DirectoryJoinConfig = {
  videoUrl: "",
  formUrl: "",
};

function isMissingObjectError(message?: string) {
  return /not found|object not found|404/i.test(message ?? "");
}

async function readJsonFile<T>(path: string): Promise<T | null> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);

  if (error) {
    if (isMissingObjectError(error.message)) return null;
    throw new Error(error.message);
  }

  try {
    return JSON.parse(await data.text()) as T;
  } catch {
    throw new Error(`Arquivo de configuração inválido: ${path}`);
  }
}

async function writeJsonFile(path: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json",
  });

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: "application/json",
    cacheControl: "60",
    upsert: true,
  });

  if (error) throw new Error(error.message);
}

export async function loadDirectoryJoinConfig(): Promise<DirectoryJoinConfig> {
  const data = await readJsonFile<DirectoryJoinConfig>(CONFIG_PATH);

  return {
    videoUrl: data?.videoUrl ?? "",
    formUrl: data?.formUrl ?? "",
    updatedAt: data?.updatedAt,
  };
}

export async function saveDirectoryJoinConfig(config: DirectoryJoinConfig) {
  const next: DirectoryJoinConfig = {
    videoUrl: config.videoUrl.trim(),
    formUrl: config.formUrl.trim(),
    updatedAt: new Date().toISOString(),
  };

  await writeJsonFile(CONFIG_PATH, next);
  return next;
}

export async function saveDirectoryJoinSubmission(input: {
  userId: string;
  fullName: string;
  email: string;
  imageUrl: string;
}) {
  const submission: DirectoryJoinSubmission = {
    userId: input.userId,
    fullName: input.fullName,
    email: input.email,
    imageUrl: input.imageUrl,
    updatedAt: new Date().toISOString(),
  };

  await writeJsonFile(`${DIRECTORY_ROOT}/${input.userId}/submission.json`, submission);
  return submission;
}

export async function listDirectoryJoinSubmissions(): Promise<DirectoryJoinSubmission[]> {
  const { data: folders, error } = await supabase.storage.from(BUCKET).list(DIRECTORY_ROOT, {
    limit: 500,
    sortBy: { column: "name", order: "asc" },
  });

  if (error) throw new Error(error.message);

  const folderNames = (folders ?? [])
    .filter((item) => item.name && item.name !== "admin" && !item.name.includes("."))
    .map((item) => item.name);

  const results = await Promise.all(
    folderNames.map(async (folder) => {
      try {
        return await readJsonFile<DirectoryJoinSubmission>(`${DIRECTORY_ROOT}/${folder}/submission.json`);
      } catch {
        return null;
      }
    }),
  );

  return results
    .filter((item): item is DirectoryJoinSubmission => Boolean(item?.imageUrl))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
