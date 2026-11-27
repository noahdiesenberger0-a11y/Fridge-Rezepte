import { redirect } from "next/navigation";
import { getHousehold } from "@/lib/data";

export default async function Home() {
  const household = await getHousehold();
  redirect(household ? "/fridge" : "/household");
}
