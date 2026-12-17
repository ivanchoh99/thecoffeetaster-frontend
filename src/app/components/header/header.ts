import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { ThemeService } from '../../services/theme.service';

interface NavLink {
  label: string;
  path: string;
}

@Component({
  selector: 'app-header',
  imports: [MatToolbar, RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  protected readonly themeService = inject(ThemeService);

  protected readonly links: NavLink[] = [
    { label: 'Inicio', path: '/' },
    { label: 'Cafés', path: '/cafes' },
    { label: 'Blog', path: '/blog' },
    { label: 'Apoya', path: '/support' },
  ];
}
