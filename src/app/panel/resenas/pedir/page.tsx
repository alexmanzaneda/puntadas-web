import InviteForm, { type InviteProduct } from '@/components/panel/InviteForm';
import { requireAdmin } from '@/lib/panel';

export default async function NewInvitePage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from('products').select('id, name, category').order('name');

  return (
    <main className="pt-6">
      <InviteForm products={(data ?? []) as InviteProduct[]} />
    </main>
  );
}
