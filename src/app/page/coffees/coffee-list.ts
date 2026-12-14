import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Header } from '../../components/header/header';
import { BrewMethod, CoffeeProcess, CoffeeSpecies, CoffeeVariety } from '../../models/coffee-content.model';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-coffee-list',
  imports: [Header, RouterLink],
  templateUrl: './coffee-list.html',
  styleUrl: './coffee-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoffeeList {
  protected readonly content = inject(ContentService);

  protected onQuery(event: Event): void {
    this.content.queryFilter.set((event.target as HTMLInputElement).value);
  }

  protected onSpecies(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.content.speciesFilter.set(value ? (value as CoffeeSpecies) : null);
  }

  protected onVariety(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.content.varietyFilter.set(value ? (value as CoffeeVariety) : null);
  }

  protected onMethod(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.content.methodFilter.set(value ? (value as BrewMethod) : null);
  }

  protected onProcess(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.content.processFilter.set(value ? (value as CoffeeProcess) : null);
  }
}
