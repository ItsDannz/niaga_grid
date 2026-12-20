import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PublicSellerProfile, SellersService } from './sellers.service';

@Controller('sellers')
export class SellersController {
  constructor(private readonly sellersService: SellersService) {}

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<PublicSellerProfile> {
    return this.sellersService.findPublicStore(id);
  }
}
