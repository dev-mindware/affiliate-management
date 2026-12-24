import { Icon } from "@/components";

export type MenuItem = {
  name: string;
  url: string;
  icon?: React.ReactNode;
  showMoreIcon?: boolean;
  items?: MenuItem[];
};

export type MenuStructure = {
  items: MenuItem[];
};

export const adminMenuItems: MenuStructure = {
  items: [
    {
      name: "Dashboard",
      url: "/dashboard",
      icon: <Icon name="LayoutDashboard" />,
    },
    {
      name: "Afiliados",
      url: "/affiliates",
      icon: <Icon name="Users" />,
    },
    {
      name: "Comissões",
      url: "/commissions",
      icon: <Icon name="BadgeDollarSign" />,
    },
    {
      name: "Pagamentos",
      url: "/withdrawals",
      icon: <Icon name="Wallet" />,
    },
    {
      name: "Planos",
      url: "/services",
      icon: <Icon name="FileText" />,
    },
    {
      name: "Materiais de Apoio",
      url: "/materiais",
      icon: <Icon name="FolderDown" />,
    },
    {
      name: "Configurações",
      url: "/definitions",
      icon: <Icon name="Settings" />,
    },
  ],
};

export const affiliateMenuItems: MenuStructure = {
  items: [
    {
      name: "Painel",
      url: "/dashboard",
      icon: <Icon name="LayoutDashboard" />,
    },
    {
      name: "Minhas Comissões",
      url: "/commissions",
      icon: <Icon name="BadgeDollarSign" />,
    },
    {
      name: "Meus Clientes",
      url: "/clientes",
      icon: <Icon name="Users" />,
    },
    {
      name: "Leads",
      url: "/leads",
      icon: <Icon name="UserPlus" />,
    },
    {
      name: "Carteira",
      url: "/wallet",
      icon: <Icon name="Wallet" />,
    },
    {
      name: "Materiais de Apoio",
      url: "/materiais",
      icon: <Icon name="FolderDown" />,
    },
    {
      name: "Planos",
      url: "/services",
      icon: <Icon name="BookOpen" />,
    },
    {
      name: "Sobre",
      url: "/sobre",
      icon: <Icon name="Info" />,
    },
    {
      name: "Configurações",
      url: "/definitions",
      icon: <Icon name="Settings" />,
    },
  ],
};
