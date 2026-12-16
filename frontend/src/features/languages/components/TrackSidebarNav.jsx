import { NavLink, useMatch } from 'react-router-dom';
import { LayoutDashboard, MessagesSquare } from 'lucide-react';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { routes } from '@/lib/routes';

// Track-level pages. NavLink sets aria-current="page" on the active one.
export function TrackSidebarNav({ languageId }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const isOverview = Boolean(useMatch(routes.track(languageId)));
  const isInterviewCenter = Boolean(useMatch(`${routes.interviewCenter(languageId)}/*`));
  const closeOnMobile = () => isMobile && setOpenMobile(false);

  const items = [
    { label: 'Overview', to: routes.track(languageId), icon: LayoutDashboard, isActive: isOverview },
    {
      label: 'Interview Center',
      to: routes.interviewCenter(languageId),
      icon: MessagesSquare,
      isActive: isInterviewCenter,
    },
  ];

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu aria-label="Track pages">
          {items.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton asChild isActive={item.isActive}>
                <NavLink to={item.to} end={item.to === routes.track(languageId)} onClick={closeOnMobile}>
                  <item.icon aria-hidden />
                  <span>{item.label}</span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
