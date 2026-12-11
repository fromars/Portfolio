import { Component } from '@angular/core';
import { PortfolioComponent } from './portfolio/portfolio.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [PortfolioComponent],
  template: '<app-portfolio />',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'fronz-portfolio';
}
