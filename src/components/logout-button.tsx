import { logOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  return (
    <form action={logOut} className="flex justify-center">
      <Button type="submit" variant="ghost" className="h-11 px-3">
        Log out
      </Button>
    </form>
  );
}
