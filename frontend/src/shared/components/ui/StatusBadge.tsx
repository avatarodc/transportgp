/** Composant réutilisable pour afficher un badge de statut coloré. */

interface StatusDef { label: string; cls: string; }

export const STATUS_MAP: Record<string, StatusDef> = {
  // Commandes
  pending:          { label: 'Commande reçue', cls: 'bg-yellow-100 text-yellow-700' },
  confirmed:        { label: 'Confirmée',      cls: 'bg-dmt-100   text-dmt-800'   },
  picked_up:        { label: 'Colis enlevé',   cls: 'bg-purple-100 text-purple-700' },
  in_transit:       { label: 'En transit',     cls: 'bg-cyan-100   text-cyan-700'   },
  out_for_delivery: { label: 'En livraison',   cls: 'bg-orange-100 text-orange-700' },
  delivered:        { label: 'Livré',          cls: 'bg-green-100  text-green-700'  },
  cancelled:        { label: 'Annulée',        cls: 'bg-red-100    text-red-700'    },
  // Rendez-vous
  scheduled:        { label: 'Planifié',     cls: 'bg-dmt-100   text-dmt-800'   },
  completed:        { label: 'Terminé',      cls: 'bg-green-100  text-green-700'  },
  // Utilisateurs
  active:           { label: 'Actif',        cls: 'bg-green-100  text-green-700'  },
  inactive:         { label: 'Inactif',      cls: 'bg-gray-100   text-gray-600'   },
};

interface StatusBadgeProps {
  status: string;
  /** Mode "pill" (arrondi complet, défaut) ou "tag" (arrondi moyen) */
  variant?: 'pill' | 'tag';
  uppercase?: boolean;
}

export function StatusBadge({ status, variant = 'pill', uppercase = false }: StatusBadgeProps) {
  const def = STATUS_MAP[status] ?? { label: status, cls: 'bg-gray-100 text-gray-600' };
  const shape = variant === 'pill' ? 'rounded-full' : 'rounded';
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 ${shape} ${def.cls} ${uppercase ? 'uppercase tracking-wide' : ''}`}>
      {uppercase ? def.label.toUpperCase() : def.label}
    </span>
  );
}
