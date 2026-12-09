import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Header } from '../../components/header/header';
import { SUPPORT } from '../../data/support';

@Component({
  selector: 'app-support',
  imports: [Header, RouterLink],
  templateUrl: './support.html',
  styleUrl: './support.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Support {
  readonly currentYear = new Date().getFullYear();
  protected readonly support = SUPPORT;

  protected scrollToBreB(): void {
    document.getElementById('bre-b')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
