import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Header } from '../../components/header/header';
import { PostMeta } from '../../models/coffee-content.model';
import { ContentService } from '../../services/content.service';

@Component({
  selector: 'app-blog-index',
  imports: [Header, RouterLink],
  templateUrl: './blog-index.html',
  styleUrl: './blog-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogIndex {
  protected readonly content = inject(ContentService);
  protected readonly posts = this.content.sortedPosts;

  protected relatedNames(post: PostMeta): string[] {
    return this.content.getRelatedCoffees(post).map((coffee) => this.content.coffeeName(coffee));
  }
}
