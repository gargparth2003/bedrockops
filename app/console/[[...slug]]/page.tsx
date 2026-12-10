import { notFound } from "next/navigation";
import { ConsoleShell } from "@/components/ConsoleShell";

const routes = new Set(["advisor","compare","applications","architecture","router","finops","reliability","evaluation","recommendations","models","model-comparison","model-battle","model-compatibility","playground","knowledge-base","agents","batch","deployment-advisor","cost-explorer","cost-calculator","budgets","optimization","cache","workloads","observability","traces","security","guardrails","activity","benchmarks","reports","settings"]);

export default async function ConsoleRoute({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await params;
  if (slug[0] && !routes.has(slug[0])) notFound();
  return <ConsoleShell slug={slug} />;
}
