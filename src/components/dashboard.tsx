import React, { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { GitHubLogoIcon } from '@radix-ui/react-icons';
import { useAtom } from 'jotai';
import {
  Bird,
  Book,
  BookOpenTextIcon,
  Bot,
  ChevronRightIcon,
  Code2,
  Settings2Icon,
  SettingsIcon,
  Share,
  SquareTerminal,
  Cog,
  SquareUser,
  PanelsTopLeft,
  ShoppingCart,
} from 'lucide-react';

import { debugAtom, mediaStreamActiveAtom, selectedNavItemAtom } from '@/lib/atoms';
import { NavItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import AvatarPanel from './avatar-panel';
import ModeToggle from './mode-toggle';
import { Models } from './models';
import { Playground } from './playground';
import { Settings } from './settings';
import { Demo } from './demo';
import { ApiTesting } from './api-testing';
import { Badge } from './ui/badge';
import { APP_NAME, GITHUB_URL, LOGO_ALT, LOGO_IMAGE } from '@/lib/constants';
import OrdersPage from '@/app/orders/page';

export function Dashboard() {
  const [mediaStreamActive] = useAtom(mediaStreamActiveAtom);
  const router = useRouter();
  const pathname = usePathname();

  const navItems: NavItem[] = [
    {
      label: 'Playground',
      icon: <SquareTerminal className="size-5" />,
      ariaLabel: 'Playground',
      content: <Playground showAvatar={true} />,
      showAvatarPanel: true,
    },
    {
      label: 'LLM Models',
      icon: <Bot className="size-5" />,
      ariaLabel: 'Models',
      content: <Models />,
      showAvatarPanel: false,
    },
    {
      label: 'API',
      icon: <Code2 className="size-5" />,
      ariaLabel: 'API Testing',
      content: <ApiTesting />,
      showAvatarPanel: false,
    },

    {
      label: 'Settings',
      icon: <Cog className="size-5" />,
      ariaLabel: 'Settings',
      content: <Settings />,
      showAvatarPanel: false,
    },
    {
      label: 'Demo',
      icon: <PanelsTopLeft className="size-5" />,
      ariaLabel: 'Demo',
      content: <Demo />,
      showAvatarPanel: false,
    },
    {
      label: 'Orders',
      icon: <ShoppingCart className="size-5" />,
      ariaLabel: 'Orders',
      content: <OrdersPage hideAvatarPlayground={true} />,
      showAvatarPanel: false,
    },
  ];

  const [selectedNavItem, setSelectedNavItem] = useAtom<NavItem>(selectedNavItemAtom);

  useEffect(() => setSelectedNavItem(navItems[0]), []);

  const handleNavItemClick = (item) => {
    setSelectedNavItem(item);
  };

  return (
    <div className="grid h-screen w-full pl-[53px]">
      <aside className="inset-y fixed left-0 z-20 flex h-full flex-col border-r">
        <div className="border-b p-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Home"
            onClick={() => router.push('/')}
            style={{ backgroundColor: '#2F5D9E' }}
          >
            <Image src={`/${LOGO_IMAGE}`} alt={LOGO_ALT} width={28} height={28} />
          </Button>
        </div>

        <nav className="grid gap-1 p-2">
          {navItems.map((item, index) => (
            <Tooltip key={index}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn('rounded-lg', selectedNavItem.ariaLabel === item.ariaLabel && 'bg-muted')}
                  aria-label={item.ariaLabel}
                  onClick={() => handleNavItemClick(item)}
                >
                  {item.icon}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={5}>
                {item.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </nav>
        <div className="mt-auto grid gap-1 p-2">
          {/* HeyGen links removed. Add Azure Speech/Avatar docs or help links here if needed. */}
        </div>
      </aside>
      <div className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-[53px] items-center gap-1 border-b bg-background px-4">
          <h1 className="text-xl font-semibold">{APP_NAME}</h1>
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <SettingsIcon className="size-4" />
                <span className="sr-only">Settings</span>
              </Button>
            </DrawerTrigger>
            <DrawerContent className="max-h-[80vh]">{selectedNavItem.content}</DrawerContent>
          </Drawer>
          <Button variant="outline" size="icon" className="ml-auto gap-1.5 text-sm" title="Share It">
            <Share className="size-3.5" />
          </Button>

          <Button variant="outline" size="icon" className="text-sm" title="GitHub Repo" asChild>
            <Link href={GITHUB_URL} target="_blank">
              <GitHubLogoIcon className="size-5" />
            </Link>
          </Button>

          <ModeToggle />
        </header>
        <main className="grid flex-1 gap-4 overflow-hidden p-4 md:grid-cols-2 lg:grid-cols-4">
          <div
            className={cn(
              'relative flex-col items-start gap-8 md:flex',
              selectedNavItem.showAvatarPanel ? 'lg:col-span-1' : 'md:col-span-1 lg:col-span-4',
            )}
            style={{ height: 'calc(100vh - 53px)' }}
            x-chunk="dashboard-03-chunk-0"
          >
            {selectedNavItem.content}
          </div>
          {/* Only show avatar panel if flag is set, and use right 2 columns */}
          {selectedNavItem.showAvatarPanel && (
            <div className="lg:col-span-3 flex">
              <AvatarPanel mediaStreamActive={mediaStreamActive} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
