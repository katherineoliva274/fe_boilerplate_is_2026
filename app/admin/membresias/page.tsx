
import { redirect } from "next/navigation";
import { getAccessToken } from "@/lib/session";
import { backendApiUrl } from "@/lib/backend-url";
import FormularioMembresias from "./formulario-membresias";

export type PlanAPI = {
  id: string;
  name: string;
  type: string;
  priceUsd: string;
  durationMonths?: number | null;
  durationDays?: number | null;
  classCredits?: number | null;
  benefits: string[];
  status: string;
};

export default async function CompraRenovacionPage() {
  const token = await getAccessToken();

  if (!token) {
    redirect("/login");
  }

  // Verificar el usuario autenticado
  const usuarioResponse = await fetch(
    backendApiUrl("auth/me"),
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  if (usuarioResponse.status === 401) {
    redirect("/login");
  }

  if (!usuarioResponse.ok) {
    throw new Error(
      `No se pudo verificar el usuario. HTTP ${usuarioResponse.status}`
    );
  }

  const usuario = await usuarioResponse.json();

  if (!usuario.isActive) {
    redirect("/login");
  }

  if (usuario.role !== "RECEPCION_ADMIN") {
    redirect("/");
  }

  // Obtener planes activos del backend
  let planes: PlanAPI[] = [];
  let errorPlanes = "";

  try {
    const response = await fetch(
      backendApiUrl("membership-plans", "status=ACTIVO"),
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const resultado = await response.json();

    if (!Array.isArray(resultado.data)) {
      throw new Error("Respuesta de planes inválida.");
    }

    planes = resultado.data.filter(
      (plan: PlanAPI) => plan.status === "ACTIVO"
    );
  } catch (error) {
    console.error("Error al cargar planes:", error);
    errorPlanes = "No se pudieron cargar los planes activos.";
  }

  return (
    <FormularioMembresias
      planes={planes}
      errorPlanes={errorPlanes}
    />
  );
}
