import React, { useState, useEffect } from 'react';
import styles from '../../components/au small finance/Ausmallfinanceform.module.css';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import StageCalculater from '../../components/stage calculater/StageCalculater';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** Serialize form values for React Router state; map file fields to data URLs and align report keys. */
function buildReportPayload(data) {
  const out = {};

  // First, copy all original fields (PascalCase from backend)
  for (const [k, v] of Object.entries(data)) {
    if (v != null && v !== '') {
      out[k] = v;
    }
  }

  const copyIf = (from, to) => {
    if (out[from] != null && out[from] !== '') out[to] = out[from];
  };

  // Map PascalCase backend fields to camelCase frontend fields
  const fieldMappings = {
    'ApplicantsNames': 'applicantsName',
    'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
    'DateofSiteVisit': 'dateOfSiteVisit',
    'DateofReportrelease': 'dateOfReportRelease',
    'ProposalIdApplicationNo': 'proposalIdApplicationNo',
    'TransactionType': 'transactionType',
    'BranchnameID': 'branchNameId',
    'Requestfrom': 'requestFrom',
    'NameofCurrentOwnerSeller': 'nameOfCurrentOwnerSeller',
    'NameofthePersonmetAtasite': 'nameOfPersonMetAtSite',
    'ContactDetailsOfPersonmetAtsite': 'contactDetailsOfPersonMetAtSite',
    'AddressAsperTRF': 'addressAsPerTRF',
    'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
    'AddressasperActualAtsite': 'addressAsPerActualSite',
    'StatusHolding': 'statusHolding',
    'DeleveryAgency': 'deliveryAgency',
    'TypeofProperty': 'typeOfProperty',
    'NameoftheState': 'nameOfState',
    'MainLocality': 'mainLocality',
    'SubLocality': 'subLocality',
    'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
    'NearestLandmark': 'nearestLandmark',
    'Pincode': 'pincode',
    'Occupationstatus': 'occupationStatus',
    'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
    'NameoftheCityTownVillage': 'nameOfCityTownVillage',
    'RoofConstructionType': 'roofConstructionType',
    'TypeofStructure': 'typeOfStructure',
    'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
    'LocatedonfloorNo': 'locatedOnFloorNo',
    'ExternalFinishing': 'externalFinishing',
    'InternalFinishing': 'internalFinishing',
    'TypesofFlooring': 'typesOfFlooring',
    'PresentAgeofBuilding': 'presentAgeOfBuilding',
    'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
    'Latitude': 'latitude',
    'Longitude': 'longitude',
    'InfrastructureintheArea': 'infrastructureInArea',
    'AmenitiesintheArea': 'amenitiesInArea',
    'ClassofLocality': 'classOfLocality',
    'TypeOfRoad': 'typeOfRoad',
    'WidthOfRoad': 'widthOfRoad',
    'ElectricficationElectricpole': 'electrification',
    'DistanceFromBusStopKM': 'distanceFromBusStop',
    'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
    'DistanceFromMainMarketKM': 'distanceFromMainMarket',
    'PropertyfallsunderSeismicZone': 'seismicZone',
    'PropertyfallsunderFloodZone': 'floodZone',
    'PropertyfallsunderCycloneZone': 'cycloneZone',
    'Uploadphotosatelitemap': 'satelliteMap',
    'UploadphotoHall': 'hallPhoto',
    'UploadphotoKichen': 'kitchenPhoto',
    'UploadphotoBedroom': 'bedroomPhoto',
    'UploadphotoOtherroom': 'otherRoomPhoto',
    'UploadphotoOther': 'otherPhoto',
    'UploadphotoExternalPhoto': 'externalPhoto',
    'UploadphotoFrontSIte': 'frontSitePhoto',
    'UploadphotoRoadSIte': 'roadSitePhoto',
    'UploadphotoSelfiWithProperty': 'selfieWithProperty',
    'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
  };

  // Apply all field mappings
  for (const [from, to] of Object.entries(fieldMappings)) {
    copyIf(from, to);
  }

  // Additional mappings for special cases
  copyIf('RateRangeofinthelocality', 'RateRangeofinthelocality(RSpersq.ft.)');
  copyIf(
    'LocalityzoningtypeasperLatestDevelopmentMasterPlan',
    'Locality/zoning typeasperLatestDevelopmentMasterPlan'
  );

  // Legacy file mappings (keep for backward compatibility)
  const fileToReport = {
    satelliteMap: 'Uploadphotosatelitemap',
    hall: 'UploadphotoHall',
    kitchen: 'UploadphotoKichen',
    bedroom: 'UploadphotoBedroom',
    otherRoom: 'UploadphotoOtherRoom',
    otherPhoto: 'UploadphotoOtherPhoto',
    externalPhoto: 'UploadphotoExternalPhoto',
    frontSite: 'UploadphotoFrontSite',
    roadSite: 'UploadphotoRoadSite',
    selfieWithProperty: 'UploadphotoSelfieWithProperty',
    selfieWithPerson: 'UploadphotoSelfieWithPerson',
    firmBackgroundLogo: 'firmBackgroundLogo',
  };

  // Define photo labels for each field
  const photoLabels = {
    'Uploadphotosatelitemap': 'Satellite Map',
    'UploadphotoHall': 'Hall',
    'UploadphotoKichen': 'Kitchen',
    'UploadphotoBedroom': 'Bedroom',
    'UploadphotoOtherRoom': 'Other Room',
    'UploadphotoOtherPhoto': 'Other Photo',
    'UploadphotoExternalPhoto': 'External Photo',
    'UploadphotoFrontSite': 'Front Site',
    'UploadphotoRoadSite': 'Road Site',
    'UploadphotoSelfieWithProperty': 'Selfie with Property',
    'UploadphotoSelfieWithPerson': 'Selfie with Person'
  };

  // First pass: collect all uploaded photos with their original labels
  const uploadedPhotos = [];
  for (const [from, to] of Object.entries(fileToReport)) {
    if (out[from] != null && out[from] !== '') {
      uploadedPhotos.push({
        from,
        to,
        data: out[from],
        label: photoLabels[to] || to
      });
    }
  }

  // Second pass: fill placeholders in order with photos and labels
  // Define the order of photo placeholders
  const photoPlaceholders = [
    'Uploadphotosatelitemap',
    'UploadphotoHall',
    'UploadphotoKichen',
    'UploadphotoBedroom',
    'UploadphotoOtherRoom',
    'UploadphotoOtherPhoto',
    'UploadphotoExternalPhoto',
    'UploadphotoFrontSite',
    'UploadphotoRoadSite',
    'UploadphotoSelfieWithProperty',
    'UploadphotoSelfieWithPerson'
  ];

  let photoIndex = 0;
  for (const placeholder of photoPlaceholders) {
    if (photoIndex < uploadedPhotos.length) {
      // Assign the next uploaded photo to this placeholder
      out[placeholder] = uploadedPhotos[photoIndex].data;
      // Store the original label for this photo
      out[placeholder + '_label'] = uploadedPhotos[photoIndex].label;
      photoIndex++;
    }
  }

  console.log('=== buildReportPayload Complete ===');
  console.log('Input fields:', Object.keys(data).length);
  console.log('Output fields:', Object.keys(out).length);
  console.log('Sample mapped fields:', {
    applicantsName: out.applicantsName,
    dateOfTechnicalInitiation: out.dateOfTechnicalInitiation,
    proposalIdApplicationNo: out.proposalIdApplicationNo
  });

  return out;
}

export default function LaxmiIndiaFinanceForm() {
  const [formData, setFormData] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFormId, setSavedFormId] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 12;

  // Page titles for navigation
  const pageConfig = [
    { page: 1, title: 'General Information', section: 'general' },
    { page: 2, title: 'Basic Details', section: 'basic' },
    { page: 3, title: 'Boundaries & Dimensions', section: 'boundaries' },
    { page: 4, title: 'Area & Property Details', section: 'area' },
    { page: 5, title: 'Building Approvals', section: 'approvals' },
    { page: 6, title: 'Property Valuation', section: 'valuation' },
    { page: 7, title: 'Market Value', section: 'market-value' },
    { page: 8, title: 'Price Confirmation', section: 'price-confirm' },
    { page: 9, title: 'Remarks/Observations', section: 'remarks' },
    { page: 10, title: 'Property Verified Details', section: 'verified' },
    { page: 11, title: 'Declaration', section: 'declaration' },
    { page: 12, title: 'Photo Uploads', section: 'photos' }
  ];

  // Navigation handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageClick = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [showCalculator, setShowCalculator] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Load existing form data if editing
  useEffect(() => {
    const loadFormData = async () => {
      const formId = location.state?.formId;
      if (formId) {
        try {
          const response = await axios.get(`${API_BASE_URL}/ausmall-finance-form/${formId}`);

          console.log('Form load response:', response.data); // Debug log

          if (response.data.success && response.data.data) {
            setSavedFormId(formId);
            const loadedData = response.data.data;
            console.log('Loaded form data from DB:', loadedData); // Debug log

            // Convert PascalCase backend fields to camelCase frontend fields for display
            const backendToFrontendMapping = {
              'BankName': 'bankName',
              'LoanAmount': 'loanAmount',
              'NameofvaluationAgency': 'nameOfvaluationAgency',
              'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
              'ApplicantsNames': 'applicantsName',
              'DateofSiteVisit': 'dateOfSiteVisit',
              'Requestform': 'requestFrom',
              'DateofReportrelease': 'dateOfReportRelease',
              'ProposalIdApplicationNo': 'proposalIdApplicationNo',
              'TransactionType': 'transactionType',
              'BranchnameID': 'branchNameId',
              'NameofCurrentOwnerSeller': 'currentOwnerSellerName',
              'NameofthePersonmetAtasite': 'personMetAtSiteName',
              'ContactDetailsOfPersonmetAtsite': 'contactNoForPersonMet',
              'AddressAsperTRF': 'addressAsPerTRF',
              'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
              'AddressasperActualAtsite': 'addressAsPerActualSite',
              'StatusHolding': 'statusHolding',
              'DeleveryAgency': 'deliveryAgency',
              'TypeofProperty': 'typeOfProperty',
              'NameoftheState': 'nameOfState',
              'MainLocality': 'mainLocality',
              'SubLocality': 'subLocality',
              'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
              'NearestLandmark': 'nearestLandmark',
              'Pincode': 'pincode',
              'Occupationstatus': 'occupationStatus',
              'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
              'NameoftheCityTownVillage': 'nameOfCityTownVillage',
              'RoofConstructionType': 'roofConstructionType',
              'TypeofStructure': 'typeOfStructure',
              'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
              'LocatedonfloorNo': 'locatedOnFloorNo',
              'ExternalFinishing': 'externalFinishing',
              'InternalFinishing': 'internalFinishing',
              'TypesofFlooring': 'typesOfFlooring',
              'PresentAgeofBuilding': 'presentAgeOfBuilding',
              'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
              'Latitude': 'latitude',
              'Longitude': 'longitude',
              'InfrastructureintheArea': 'infrastructureInArea',
              'AmenitiesintheArea': 'amenitiesInArea',
              'ClassofLocality': 'classOfLocality',
              'TypeOfRoad': 'typeOfRoad',
              'WidthOfRoad': 'widthOfRoad',
              'ElectricficationElectricpole': 'electrification',
              'DistanceFromBusStopKM': 'distanceFromBusStop',
              'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
              'DistanceFromMainMarketKM': 'distanceFromMainMarket',
              'PropertyfallsunderSeismicZone': 'seismicZone',
              'PropertyfallsunderFloodZone': 'floodZone',
              'PropertyfallsunderCycloneZone': 'cycloneZone',
              'Uploadphotosatelitemap': 'satelliteMap',
              'UploadphotoHall': 'hall',
              'UploadphotoKichen': 'kitchen',
              'UploadphotoBedroom': 'bedroom',
              'UploadphotoOtherroom': 'otherRoom',
              'UploadphotoOther': 'otherPhoto',
              'UploadphotoExternalPhoto': 'externalPhoto',
              'UploadphotoFrontSIte': 'frontSite',
              'UploadphotoRoadSIte': 'roadSite',
              'UploadphotoSelfiWithProperty': 'selfieWithProperty',
              'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
            };

            const convertedData = {};

            // Convert backend fields to frontend fields
            for (const [backendKey, frontendKey] of Object.entries(backendToFrontendMapping)) {
              if (loadedData[backendKey] !== undefined && loadedData[backendKey] !== null && loadedData[backendKey] !== '') {
                convertedData[frontendKey] = loadedData[backendKey];
              }
            }

            // Also keep original PascalCase fields for compatibility
            for (const [key, value] of Object.entries(loadedData)) {
              if (!backendToFrontendMapping[key] && value !== undefined && value !== null && value !== '') {
                convertedData[key] = value;
              }
            }

            console.log('Converted data for frontend:', convertedData);
            console.log('Photo fields loaded:', {
              satelliteMap: convertedData.satelliteMap ? 'YES' : 'NO',
              hall: convertedData.hall ? 'YES' : 'NO',
              kitchen: convertedData.kitchen ? 'YES' : 'NO'
            });

            setFormData(convertedData);
          } else {
            console.error('Invalid response structure:', response.data);
            alert('Failed to load form data: Invalid response format');
          }
        } catch (error) {
          console.error('Error loading form:', error);
          console.error('Error details:', error.response?.data);
          alert(`Failed to load form data: ${error.response?.data?.message || error.message}`);
        }
      }
    };
    loadFormData();
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    console.log(`Field changed: ${name} = ${value}`); // Debug log

    // Handle file inputs
    if (type === 'file' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    // Update form data and calculate dependent fields
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Auto-calculate TotalValue when SBUA or AdoptedRate changes
      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;

        console.log('Auto-calc triggered:', { name, value, sbua, adoptedRate }); // Debug

        // Calculate: SBUA × Adopted Rate = Total Value
        const totalValue = sbua * adoptedRate;

        console.log('Calculated TotalValue:', totalValue); // Debug

        // Only update if both values are present
        if (sbua > 0 && adoptedRate > 0) {
          updated.TotalValue = totalValue.toFixed(2);
          console.log('Updated TotalValue:', updated.TotalValue); // Debug
        } else if (sbua === 0 || adoptedRate === 0) {
          updated.TotalValue = '0';
        }

        // Also recalculate TotalFairMarketValue (for Flat/Shop/Office) when SBUA or AdoptedRate changes
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTotalValue = parseFloat(updated.TotalValue) || 0;

        // Calculate: (SBUA × Adopted Rate) + Additional Cost = Total Fair Market Value
        const totalFairMarketValue = newTotalValue + additionalsCost;

        if (newTotalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValue (for Flat/Shop/Office) when TotalValue or AdditionalsCost changes
      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;

        console.log('TotalValue + AdditionalsCost calculation:', {
          name,
          value,
          totalValue,
          additionalsCost
        }); // Debug

        // Calculate: Total Value + Additional Cost = Total Fair Market Value (for Flat/Shop/Office)
        const totalFairMarketValue = totalValue + additionalsCost;

        console.log('Calculated TotalFairMarketValue:', totalFairMarketValue); // Debug

        if (totalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);

          console.log('Updated values:', {
            TotalFairMarketValue: updated.TotalFairMarketValue
          }); // Debug
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalLandValue when LandPlotArea, RecommendedRate, or SpecialAmenities changes
      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;

        // Calculate: (Land Area × Recommended Rate)  = Total Land Value
        const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;

        if (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) {
          updated.TotalLandValue = totalLandValue.toFixed(2);
        } else {
          updated.TotalLandValue = '0';
        }
      }

      // Auto-calculate Totalvalue when AdoptableBuiltUpArea or ConstructionCost changes
      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;

        // Calculate: Adoptable Built-up Area × Construction Cost = Total Construction Value
        const totalConstructionValue = adoptableBuiltUpArea * constructionCost;

        if (adoptableBuiltUpArea > 0 || constructionCost > 0) {
          updated.Totalvalue = totalConstructionValue.toFixed(2);
        } else {
          updated.Totalvalue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValues (for Independent House/Bungalow) when Totalvalue, TotalLandValue, or AdditionalCosts changes
      if (name === 'Totalvalue' || name === 'TotalLandValue' || name === 'AdditionalCosts') {
        const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
        const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
        const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;

        // Calculate: Total Land Value + Total Construction Value + Additional Amenities Cost = Total Fair Market Value (for Independent House/Bungalow)
        const totalFairMarketValueHouse = totalLandValue + totalConstructionValue + additionalCosts;

        if (totalConstructionValue > 0 || totalLandValue > 0 || additionalCosts > 0) {
          updated.TotalFairMarketValues = totalFairMarketValueHouse.toFixed(2);
        } else {
          updated.TotalFairMarketValues = '0';
        }
      }

      return updated;
    });
  };

  const handleImageChange = (fieldName, e) => {
    const file = e.target.files[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [fieldName]: reader.result // Store base64 data URL
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setSaveMessage('');
    try {

      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Send all form data directly (model expects flat structure)
      const payload = {
        ...convertedData,
        status: 'draft'
      };

      console.log('=== SAVE DRAFT DEBUG ===');
      console.log('Form Data being saved:', formData);
      console.log('Converted payload being sent:', payload);
      console.log('Number of fields:', Object.keys(payload).length);

      let response;
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      if (savedFormId) {
        // Update existing draft
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Update response:', response.data);
        setSaveMessage('Draft updated successfully!');
        alert('Draft updated successfully!');
      } else {
        // Create new draft
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Create response:', response.data);
        setSavedFormId(response.data.data._id);
        setSaveMessage('Draft saved successfully! You can continue editing or submit when ready.');
        alert('Draft saved successfully! You can continue editing or submit when ready.');
      }

      // DO NOT navigate - stay on the form page so user can continue editing
    } catch (error) {
      console.error('Error saving draft:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to save draft: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUploading(true);

    console.log('=== FORM SUBMISSION STARTED ===');
    console.log('Current formData:', formData);
    console.log('Number of fields:', Object.keys(formData).length);

    try {
      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Update status to submitted and save to backend
      const payload = {
        ...convertedData,
        status: 'submitted'
      };

      console.log('Submitting form with status=submitted to backend...');

      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      let response;
      if (savedFormId) {
        // Update existing form with submitted status
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Form updated with submitted status:', response.data);
      } else {
        // Create new form with submitted status
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Form created with submitted status:', response.data);
        setSavedFormId(response.data.data._id);
      }

      // Build report payload for final report page
      const reportPayload = buildReportPayload(formData);

      console.log('Form data prepared for final report');
      console.log('Navigating to final report...');

      // Show success notification
      alert('Form submitted successfully! Redirecting to final report...');

      // Determine which final report to navigate to based on current path
      let reportRoute = '/Jana-report'; // default
      const currentPath = location.pathname;

      if (currentPath.includes('Sundaram')) {
        reportRoute = '/Sundaram-report';
      } else if (currentPath.includes('Cholamandalam')) {
        reportRoute = '/Cholamandalam-report';
      } else if (currentPath.includes('Godrejcapital')) {
        reportRoute = '/Godrejcapital-report';
      } else if (currentPath.includes('LandTfinance')) {
        reportRoute = '/LandTfinance-report';
      } else if (currentPath.includes('UgroCapital')) {
        reportRoute = '/UgroCapital-report';
      } else if (currentPath.includes('Nido')) {
        reportRoute = '/Nido-report';
      } else if (currentPath.includes('Idfc')) {
        reportRoute = '/Idfc-report';
      } else if (currentPath.includes('YesBank')) {
        reportRoute = '/YesBank-report';
      } else if (currentPath.includes('JalgaonBank')) {
        reportRoute = '/JalgaonBank-report';
      } else if (currentPath.includes('MotilalOswalBank')) {
        reportRoute = '/MotilalOswalBank-report';
      } else if (currentPath.includes('StarHousing')) {
        reportRoute = '/StarHousing-report';
      } else if (currentPath.includes('CapitalIndia')) {
        reportRoute = '/CapitalIndia-report';
      } else if (currentPath.includes('SvatantraHousingFinanceCorporation')) {
        reportRoute = '/SvatantraHousingFinanceCorporation-report';
      } else if (currentPath.includes('CreditSaisitionIndia')) {
        reportRoute = '/CreditSaisitionIndia-report';
      } else if (currentPath.includes('IflFinance')) {
        reportRoute = '/IflFinance-report';
      } else if (currentPath.includes('LaxmiIndiaFinance')) {
        reportRoute = '/LaxmiIndiaFinance-report';
      } else if (currentPath.includes('PeopleHomeFinance')) {
        reportRoute = '/PeopleHomeFinance-report';
      } else if (currentPath.includes('SitaraHousingFinance')) {
        reportRoute = '/SitaraHousingFinance-report';
      } else if (currentPath.includes('Smfg')) {
        reportRoute = '/Smfg-report';
      } else if (currentPath.includes('UnnatiFinserv')) {
        reportRoute = '/UnnatiFinserv-report';
      } else if (currentPath.includes('WesternCapital')) {
        reportRoute = '/WesternCapital-report';
      } else if (currentPath.includes('Jana')) {
        reportRoute = '/Jana-report';
      } else if (currentPath.includes('ausmallfinance')) {
        reportRoute = '/ausmallfinance-report';
      }

      console.log('Navigating to:', reportRoute);

      // Navigate to appropriate final report with formData
      navigate(reportRoute, {
        state: {
          formData: reportPayload
        }
      });

    } catch (error) {
      console.error('Error submitting form:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to submit form: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsUploading(false);
    }
  };



  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={styles.quickAccessNav}>
        <h3 className={styles.navTitle}>Quick Access Tools</h3>
        <div className={styles.quickAccessButtons}>
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.gmail}`}
            title="Open Gmail"
          >
            <span className={styles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a
            href="https://web.whatsapp.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.whatsapp}`}
            title="Open WhatsApp"
          >
            <span className={styles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maps}`}
            title="Open Google Maps"
          >
            <span className={styles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a
            href="https://chat.openai.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.chatgpt}`}
            title="Open ChatGPT"
          >
            <span className={styles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a
            href="https://eASR.igrmaharashtra.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.esar}`}
            title="Maharashtra eSAR Rates"
          >
            <span className={styles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a
            href="https://maharera.maharashtra.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maharera}`}
            title="MahaRERA Search Project"
          >
            <span className={styles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button
            type="button"
            onClick={() => setShowCalculator(!showCalculator)}
            className={`${styles.quickAccessBtn} ${styles.calculator}`}
            title="Stage Calculator"
          >
            <span className={styles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={styles.calculatorModal}>
          <div className={styles.calculatorModalContent}>
            <button
              className={styles.closeCalculator}
              onClick={() => setShowCalculator(false)}
              type="button"
            >
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}
      {/* Progress Bar */}
      <div className={styles.progressContainer}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressBarFill}
            style={{ width: `${((currentPage - 1) / (totalPages - 1)) * 100}%` }}
          />
          {pageConfig.map((config) => (
            <div
              key={config.page}
              className={`${styles.progressStep} ${currentPage === config.page ? styles.active : ''
                } ${currentPage > config.page ? styles.completed : ''}`}
              onClick={() => handlePageClick(config.page)}
            >
              <div className={styles.stepCircle}>
                {currentPage > config.page ? '' : config.page}
              </div>
              <span className={styles.stepLabel}>{config.title}</span>
            </div>
          ))}
        </div>
      </div>




      <form className={styles.form} onSubmit={handleSubmit}>

        <h2 className={styles.pageTitle}>TECHNICAL VALUVATION REPORT</h2>

        {/* Page Content Wrapper */}
        <div className={styles.pageContent}>
          <h3 className={styles.pageTitle}>{pageConfig[currentPage - 1].title}</h3>


          {/* PAGE 1: General Information */}
          {currentPage === 1 && (
            <>
              <label htmlFor="bankName">Bank Name :</label><br />
              <input
                list="BankNameList"
                name="bankName"
                id="bankName"
                className={styles.input}
                value={formData.bankName || formData.BankName || ''}
                onChange={handleChange}
              />
              <datalist id="BankNameList">
                <option value="AU Small Finance Bank">AU Small Finance Bank</option>
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Axis Bank">Axis Bank</option>
                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                <option value="Yes Bank">Yes Bank</option>
                <option value="IDFC First Bank">IDFC First Bank</option>
                <option value="Other">Other</option>
              </datalist><br />

              <label htmlFor="loanAmount">Loan Amount (₹) :</label><br />
              <input
                type="number"
                name="loanAmount"
                id="loanAmount"
                className={styles.input}
                value={formData.loanAmount || formData.LoanAmount || ''}
                onChange={handleChange}
                placeholder="Enter loan amount"
              /><br />

              <h1>INFORMATION SHARED DURING ASSIGNMENT OF VALUATION.</h1>
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="dateOfTechnicalInitiation">Date of Technical Initiation :</label>
                  <input
                    type="text"
                    name="dateOfTechnicalInitiation"
                    id="dateOfTechnicalInitiation"
                    value={formData.dateOfTechnicalInitiation || formData.DateOfTechnicalInitiation || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="typeOfProperty">Property Title :</label>
                  <input
                    list="TypeOfPropertyList"
                    name="typeOfProperty"
                    id="typeOfProperty"
                    value={formData.typeOfProperty || formData.TypeOfProperty || ''}
                    onChange={handleChange}
                  />
                  <datalist id="TypeOfPropertyList">
                    <option value="Flat" />
                    <option value="House" />
                    <option value="Row House" />
                    <option value="Duplex" />
                    <option value="Shop" />
                    <option value="Godown" />
                    <option value="Office" />
                    <option value="Industrial" />
                    <option value="Plot" />
                    <option value="Under-Construction" />
                  </datalist>
                </div>
              </div>

              {/* Lead Proposal Number & Product */}
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="proposalIdApplicationNo">Lead Proposal Number :</label>
                  <input
                    type="text"
                    name="proposalIdApplicationNo"
                    id="proposalIdApplicationNo"
                    value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="transactionType">Product :</label>
                  <input
                    type="text"
                    name="transactionType"
                    id="transactionType"
                    value={formData.transactionType || formData.TransactionType || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Applicant Name */}
              <div className={styles.fieldGroup}>
                <label htmlFor="applicantsName">Name of Customer / Applicant :</label>
                <input
                  type="text"
                  name="applicantsName"
                  id="applicantsName"
                  value={formData.applicantsName || formData.ApplicantsName || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Ownership */}
              <div className={styles.fieldGroup}>
                <label htmlFor="currentOwnerSellerName">Ownership As per Doc&apos;s :</label>
                <input
                  type="text"
                  name="currentOwnerSellerName"
                  id="currentOwnerSellerName"
                  value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Contact No & Purpose of Valuation */}
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="requestFrom">Contact No. Of Customer :</label>
                  <input
                    type="text"
                    name="requestFrom"
                    id="requestFrom"
                    value={formData.requestFrom || formData.RequestFrom || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="requestedFrom">Purpose of Valuation :</label>
                  <input
                    type="text"
                    name="requestedFrom"
                    id="requestedFrom"
                    value={formData.requestedFrom || formData.RequestedFrom || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Lease/Free Hold & Occupation Status */}
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="statusHolding">Lease Hold or Free Hold :</label>
                  <input
                    list="StatusHoldingList"
                    name="statusHolding"
                    id="statusHolding"
                    value={formData.statusHolding || formData.StatusHolding || ''}
                    onChange={handleChange}
                  />
                  <datalist id="StatusHoldingList">
                    <option value="Free Hold" />
                    <option value="Lease Holding" />
                  </datalist>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="OccupationStatus">Occupation Status :</label>
                  <input
                    list="OccupationStatusList"
                    name="OccupationStatus"
                    id="OccupationStatus"
                    value={formData.OccupationStatus || formData.occupationStatus || ''}
                    onChange={handleChange}
                  />
                  <datalist id="OccupationStatusList">
                    <option value="SELF OCCUPIED" />
                    <option value="Rented" />
                    <option value="Vacant" />
                    <option value="Under-Construction" />
                  </datalist>
                </div>
              </div>

              {/* Documents Provided & Branch */}
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="docProvided1">Documents as Provided :</label>
                  <div className={styles.multiInputStack}>
                    <input
                      type="text"
                      name="docProvided1"
                      id="docProvided1"
                      placeholder=""
                      className={styles.input}
                      value={formData.docProvided1 || formData.DocProvided1 || ''}
                      onChange={handleChange}
                    />
                     <label htmlFor="docProvided2">Documents as Provided :</label>
                    <input
                      type="text"
                      name="docProvided2"
                      id="docProvided2"
                      placeholder=""
                      className={styles.input}
                      value={formData.docProvided2 || formData.DocProvided2 || ''}
                      onChange={handleChange}
                    />
                     <label htmlFor="docProvided3">Documents as Provided :</label>
                    <input
                      type="text"
                      name="docProvided3"
                      id="docProvided3"
                      placeholder=""
                      className={styles.input}
                      value={formData.docProvided3 || formData.DocProvided3 || ''}
                      onChange={handleChange}
                    />
                     <label htmlFor="docProvided4">Documents as Provided :</label>
                    <input
                      type="text"
                      name="docProvided4"
                      id="docProvided4"
                      placeholder=""
                      className={styles.input}
                      value={formData.docProvided4 || formData.DocProvided4 || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="branchInput">BRANCH :</label>
                  <input
                    type="text"
                    name="branchInput"
                    id="branchInput"
                    placeholder=""
                    className={styles.input}
                    value={formData.branchInput || formData.BranchInput || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

            </>
          )}

          {/* PAGE 2: Basic Details */}
          {currentPage === 2 && (
            <>
              <div className={styles.fieldGroup}>
                <label htmlFor="addressAsPerLegalDocuments">
                  Address as per Legal documents :
                </label>
                <input
                  type="text"
                  name="addressAsPerLegalDocuments"
                  id="addressAsPerLegalDocuments"
                  value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="addressAsPerActualSite">Address as per actual at site :</label>
                <input
                  type="text"
                  name="addressAsPerActualSite"
                  id="addressAsPerActualSite"
                  value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="ClassOfLocality">Type of locality :</label>
                <input
                  list="ClassOfLocalityList"
                  name="ClassOfLocality"
                  id="ClassOfLocality"
                  value={formData.ClassOfLocality || formData.classOfLocality || ''}
                  onChange={handleChange}
                />
                <datalist id="ClassOfLocalityList">
                  <option value="RESIDENTIAL" />
                  <option value="Industrial" />
                  <option value="Commercial" />
                </datalist>
              </div>

              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="branchNameId">Distance from Branch * :</label>
                  <input
                    type="text"
                    name="branchNameId"
                    id="branchNameId"
                    value={formData.branchNameId || formData.BranchNameId || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="DistanceFromRailwayStation">Nearest Railway Station :</label>
                  <input
                    type="text"
                    name="DistanceFromRailwayStation"
                    id="DistanceFromRailwayStation"
                    value={formData.DistanceFromRailwayStation || formData.distanceFromRailwayStation || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="DistanceFromBusStop">Nearest Bus Stand :</label>
                  <input
                    type="text"
                    name="DistanceFromBusStop"
                    id="DistanceFromBusStop"
                    value={formData.DistanceFromBusStop || formData.distanceFromBusStop || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="DistanceFromMainMarket">Nearest Hospital :</label>
                  <input
                    type="text"
                    name="DistanceFromMainMarket"
                    id="DistanceFromMainMarket"
                    value={formData.DistanceFromMainMarket || formData.distanceFromMainMarket || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* No. of houses / units */}
              <div className={styles.fieldGroup}>
                <label htmlFor="addressAsPerTRF">
                  No. of houses/Mortgage Property /units (Approx) * :
                </label>
                <input
                  type="text"
                  name="addressAsPerTRF"
                  id="addressAsPerTRF"
                  value={formData.addressAsPerTRF || formData.AddressAsPerTRF || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Total development in Surrounding */}
              <div className={styles.fieldGroup}>
                <label htmlFor="totalDevelopmentSurrounding">
                  Total development in Surrounding Mortgage Property (%) * :
                </label>
                <input
                  type="text"
                  name="totalDevelopmentSurrounding"
                  id="totalDevelopmentSurrounding"
                  value={formData.totalDevelopmentSurrounding || formData.TotalDevelopmentSurrounding || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Type of locality */}
              <div className={styles.fieldGroup}>
                <label htmlFor="localityClass">
                  Type of locality (Lower Class/ Middle / Upper Middle) :
                </label>
                <input
                  list="LocalityClassList"
                  name="localityClass"
                  id="localityClass"
                  value={formData.localityClass || formData.LocalityClass || ''}
                  onChange={handleChange}
                />
                <datalist id="LocalityClassList">
                  <option value="Lower Class" />
                  <option value="Middle Class" />
                  <option value="Upper Middle Class" />
                </datalist>
              </div>

              {/* Negative to the Locality */}
              <div className={styles.fieldGroup}>
                <label htmlFor="PropertyIdentifiable">
                  Any Negative to the Locality (Crematoriums, Slums, riot prone, gases, chemical hazards, Mining site, Waste dump sites, High Tension line etc.) :
                </label>
                <input
                  list="PropertyIdentifiableList"
                  name="PropertyIdentifiable"
                  id="PropertyIdentifiable"
                  value={formData.PropertyIdentifiable || formData.propertyIdentifiable || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyIdentifiableList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="branchDistanceInput">Distance from Branch :</label>
                <input
                  type="text"
                  name="branchDistanceInput"
                  id="branchDistanceInput"
                  placeholder=""
                  className={styles.input}
                  value={formData.branchDistanceInput || formData.BranchDistanceInput || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="subRegistrarOfficeInput">SUB REGISTRAR OFFICE :</label>
                <input
                  type="text"
                  name="subRegistrarOfficeInput"
                  id="subRegistrarOfficeInput"
                  placeholder=""
                  className={styles.input}
                  value={formData.subRegistrarOfficeInput || formData.SubRegistrarOfficeInput || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="dlcRateInput">DLC RATE :</label>
                <input
                  type="text"
                  name="dlcRateInput"
                  id="dlcRateInput"
                  placeholder=""
                  className={styles.input}
                  value={formData.dlcRateInput || formData.DlcRateInput || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="locationNameInput">Location Name :</label>
                <input
                  type="text"
                  name="locationNameInput"
                  id="locationNameInput"
                  placeholder=""
                  className={styles.input}
                  value={formData.locationNameInput || formData.LocationNameInput || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.gridFourCol}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="seismicZoneInput">Seismic Zone :</label>
                  <input
                    type="text"
                    name="seismicZoneInput"
                    id="seismicZoneInput"
                    placeholder=""
                    className={styles.input}
                    value={formData.seismicZoneInput || formData.SeismicZoneInput || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="cycloneZoneInput">Cyclone Zone :</label>
                  <input
                    type="text"
                    name="cycloneZoneInput"
                    id="cycloneZoneInput"
                    placeholder=""
                    className={styles.input}
                    value={formData.cycloneZoneInput || formData.CycloneZoneInput || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="floodZoneInput">Flood Zone :</label>
                  <input
                    type="text"
                    name="floodZoneInput"
                    id="floodZoneInput"
                    placeholder=""
                    className={styles.input}
                    value={formData.floodZoneInput || formData.FloodZoneInput || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="landslideZoneInput">Landslide Zone :</label>
                  <input
                    type="text"
                    name="landslideZoneInput"
                    id="landslideZoneInput"
                    placeholder=""
                    className={styles.input}
                    value={formData.landslideZoneInput || formData.LandslideZoneInput || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Condition of Approach Road */}
              <div className={styles.fieldGroup}>
                <label htmlFor="WidthOfRoad">Condition of Approach Road :</label>
                <input
                  list="WidthOfRoadList"
                  name="WidthOfRoad"
                  id="WidthOfRoad"
                  value={formData.WidthOfRoad || formData.widthOfRoad || ''}
                  onChange={handleChange}
                />
                <datalist id="WidthOfRoadList">
                  <option value="5 feet" />
                  <option value="10 Feet" />
                  <option value="15 feet" />
                  <option value="20 feet" />
                </datalist>
              </div>

              {/* Nearby Landmark */}
              <div className={styles.fieldGroup}>
                <label htmlFor="NearestLandmark">Near by Landmark :</label>
                <input
                  type="text"
                  name="NearestLandmark"
                  id="NearestLandmark"
                  value={formData.NearestLandmark || formData.nearestLandmark || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Basic Amenities */}
              <div className={styles.fieldGroup}>
                <label htmlFor="basicAmenitiesAvailable">
                  Whether basic amenities like water, electricity, road, sewerage, telephone are available ? :
                </label>
                <input
                  type="text"
                  name="basicAmenitiesAvailable"
                  id="basicAmenitiesAvailable"
                  value={formData.basicAmenitiesAvailable || formData.BasicAmenitiesAvailable || ''}
                  onChange={handleChange}
                />
              </div>

            </>
          )}

          {/* PAGE 3: Boundaries */}
          {currentPage === 3 && (
            <>
             

              <div className={styles.gridFiveCol}>
                <lable>Description</lable>
              </div>

              <div className={styles.gridFiveCol}>
                <label>As Per Document</label>
                <lable>North</lable>
                <input
                  type="text"
                  name="northAsPerDocument"
                  placeholder=""
                  className={styles.input}
                  value={formData.northAsPerDocument || formData.NorthAsPerDocument || ''}
                  onChange={handleChange}
                />
                <lable>East</lable>
                <input
                  type="text"
                  name="eastAsPerDocument"
                  placeholder=""
                  className={styles.input}
                  value={formData.eastAsPerDocument || formData.EastAsPerDocument || ''}
                  onChange={handleChange}
                />
                <lable>West</lable>
                <input
                  type="text"
                  name="westAsPerDocument"
                  placeholder=""
                  className={styles.input}
                  value={formData.westAsPerDocument || formData.WestAsPerDocument || ''}
                  onChange={handleChange}
                />
                <lable>South</lable>
                <input
                  type="text"
                  name="southAsPerDocument"
                  placeholder=""
                  className={styles.input}
                  value={formData.southAsPerDocument || formData.SouthAsPerDocument || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.gridFiveCol}>
                <label>Actual</label>
                <lable>North</lable>
                <input
                  type="text"
                  name="northActualAtSite"
                  placeholder=""
                  className={styles.input}
                  value={formData.northActualAtSite || formData.NorthActualAtSite || ''}
                  onChange={handleChange}
                />
                <lable>East</lable>
                <input
                  type="text"
                  name="eastActualAtSite"
                  placeholder=""
                  className={styles.input}
                  value={formData.eastActualAtSite || formData.EastActualAtSite || ''}
                  onChange={handleChange}
                />
                <lable>West</lable>
                <input
                  type="text"
                  name="westActualAtSite"
                  placeholder=""
                  className={styles.input}
                  value={formData.westActualAtSite || formData.WestActualAtSite || ''}
                  onChange={handleChange}
                />
                <lable>South</lable>
                <input
                  type="text"
                  name="southActualAtSite"
                  placeholder=""
                  className={styles.input}
                  value={formData.southActualAtSite || formData.SouthActualAtSite || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Financier Board / Notice */}
              <div className={styles.fieldGroup}>
                <label htmlFor="financierBoardNotice">
                  Any other features like board of the financier indicating mortgage, notice of court/any authority which may affect the security :
                </label>
                <input
                  list="FinancierBoardNoticeList"
                  name="financierBoardNotice"
                  id="financierBoardNotice"
                  value={formData.financierBoardNotice || formData.FinancierBoardNotice || ''}
                  onChange={handleChange}
                />
                <datalist id="FinancierBoardNoticeList">
                  <option value="Not Available" />
                  <option value="Available" />
                </datalist>
              </div>

              {/* Dimensions Details */}
              <h4>Dimensions Details:</h4>

              <div className={styles.gridFiveCol}>
                <lable>Description</lable>
              </div>

              <div className={styles.gridFiveCol}>
                <label>As Per Document</label>
                <lable>North</lable>
                <input
                  type="text"
                  name="docDimensionNorth"
                  placeholder=""
                  className={styles.input}
                  value={formData.docDimensionNorth || formData.DocDimensionNorth || ''}
                  onChange={handleChange}
                />
                <lable>East</lable>
                <input
                  type="text"
                  name="docDimensionEast"
                  placeholder=""
                  className={styles.input}
                  value={formData.docDimensionEast || formData.DocDimensionEast || ''}
                  onChange={handleChange}
                />
                <lable>West</lable>
                <input
                  type="text"
                  name="docDimensionWest"
                  placeholder=""
                  className={styles.input}
                  value={formData.docDimensionWest || formData.DocDimensionWest || ''}
                  onChange={handleChange}
                />
                <lable>South</lable>
                <input
                  type="text"
                  name="docDimensionSouth"
                  placeholder=""
                  className={styles.input}
                  value={formData.docDimensionSouth || formData.DocDimensionSouth || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.gridFiveCol}>
                <label>Actual</label>
                <lable>North</lable>
                <input
                  type="text"
                  name="actualDimensionNorth"
                  placeholder=""
                  className={styles.input}
                  value={formData.actualDimensionNorth || formData.ActualDimensionNorth || ''}
                  onChange={handleChange}
                />
                <lable>East</lable>
                <input
                  type="text"
                  name="actualDimensionEast"
                  placeholder=""
                  className={styles.input}
                  value={formData.actualDimensionEast || formData.ActualDimensionEast || ''}
                  onChange={handleChange}
                />
                <lable>West</lable>
                <input
                  type="text"
                  name="actualDimensionWest"
                  placeholder=""
                  className={styles.input}
                  value={formData.actualDimensionWest || formData.ActualDimensionWest || ''}
                  onChange={handleChange}
                />
                <lable>South</lable>
                <input
                  type="text"
                  name="actualDimensionSouth"
                  placeholder=""
                  className={styles.input}
                  value={formData.actualDimensionSouth || formData.ActualDimensionSouth || ''}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 4: Property Details */}
          {currentPage === 4 && (
            <>
              <div className={styles.subGroup}>
                <div className={styles.gridSixCol}>
                  <lable>Particulars</lable></div>

                <div className={styles.gridSixCol}>
                  <label>Area of land</label>
                  <lable>Area of Land (In sq.mtr)</lable>
                  <input
                    type="text"
                    name="docLandAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.docLandAreaSqMtr || formData.DocLandAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                  <lable>Area of Land (In sq. yds)</lable>
                  <input
                    type="text"
                    name="docLandAreaSqYds"
                    placeholder=""
                    className={styles.input}
                    value={formData.docLandAreaSqYds || formData.DocLandAreaSqYds || ''}
                    onChange={handleChange}
                  />
                  <lable>Area of Land (In sq. ft.)</lable>
                  <input
                    type="text"
                    name="docLandAreaSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.docLandAreaSqFt || formData.DocLandAreaSqFt || ''}
                    onChange={handleChange}
                  />
                     <lable>Plinth area of Structure (in sq. mtr.)</lable>
                  <input
                    type="text"
                    name="docPlinthAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.docPlinthAreaSqMtr || formData.DocPlinthAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                  <lable>Built up area of Structure (in sq. mtr.)</lable>
                  <input
                    type="text"
                    name="docBuiltUpAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.docBuiltUpAreaSqMtr || formData.DocBuiltUpAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridSixCol}>
                  <label>As per Site</label>
                  <lable> As per Site Area of Land (In sq.mtr)</lable>
                  <input
                    type="text"
                    name="siteLandAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.siteLandAreaSqMtr || formData.SiteLandAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                  <lable>Area of Land (In sq. yds)</lable>
                  <input
                    type="text"
                    name="siteLandAreaSqYds"
                    placeholder=""
                    className={styles.input}
                    value={formData.siteLandAreaSqYds || formData.SiteLandAreaSqYds || ''}
                    onChange={handleChange}
                  />
                  <lable>Area of Land (In sq. ft.)</lable>
                  <input
                    type="text"
                    name="siteLandAreaSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.siteLandAreaSqFt || formData.SiteLandAreaSqFt || ''}
                    onChange={handleChange}
                  />
                     <lable>Plinth area of Structure (in sq. mtr.)</lable>
                  <input
                    type="text"
                    name="sitePlinthAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.sitePlinthAreaSqMtr || formData.SitePlinthAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                  <lable>Built up area of Structure (in sq. mtr.)</lable>
                  <input
                    type="text"
                    name="siteBuiltUpAreaSqMtr"
                    placeholder=""
                    className={styles.input}
                    value={formData.siteBuiltUpAreaSqMtr || formData.SiteBuiltUpAreaSqMtr || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Floor-wise Built-up Area Grid */}
              <div className={styles.subGroup}>
                <div className={styles.gridEightCol}>
                  <lable>FLOOR</lable> </div>
                <div className={styles.gridEightCol}>
                  <label>Actual Built up area of structure (sqr-ft)</label>
                  <lable>Basment Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUpBasement"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpBasement || formData.ActualBuiltUpBasement || ''}
                    onChange={handleChange}
                  />
                  <lable>Ground Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUpGF"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpGF || formData.ActualBuiltUpGF || ''}
                    onChange={handleChange}
                  />
                   <lable>First Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUpFF"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpFF || formData.ActualBuiltUpFF || ''}
                    onChange={handleChange}
                  />
                   <lable>Second Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUpSF"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpSF || formData.ActualBuiltUpSF || ''}
                    onChange={handleChange}
                  />
                  <lable>Third Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUpTF"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpTF || formData.ActualBuiltUpTF || ''}
                    onChange={handleChange}
                  />
                   <lable>4Th Floor</lable>
                  <input
                    type="text"
                    name="actualBuiltUp4thFloor"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUp4thFloor || formData.ActualBuiltUp4thFloor || ''}
                    onChange={handleChange}
                  />
                  <lable>Actual Total BuiltUp </lable>
                  <input
                    type="text"
                    name="actualBuiltUpTotal"
                    placeholder=""
                    className={styles.input}
                    value={formData.actualBuiltUpTotal || formData.ActualBuiltUpTotal || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridEightCol}>
                  <label>Permissible Built up area of structure</label>
                  <lable>Basment Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUpBasement"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpBasement || formData.PermissibleBuiltUpBasement || ''}
                    onChange={handleChange}
                  />
                  <lable>Ground Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUpGF"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpGF || formData.PermissibleBuiltUpGF || ''}
                    onChange={handleChange}
                  />
                   <lable>First Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUpFF"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpFF || formData.PermissibleBuiltUpFF || ''}
                    onChange={handleChange}
                  />
                   <lable>Second Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUpSF"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpSF || formData.PermissibleBuiltUpSF || ''}
                    onChange={handleChange}
                  />
                   <lable>Third Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUpTF"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpTF || formData.PermissibleBuiltUpTF || ''}
                    onChange={handleChange}
                  />
                   <lable>4Th Floor</lable>
                  <input
                    type="text"
                    name="permissibleBuiltUp4thFloor"
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUp4thFloor || formData.PermissibleBuiltUp4thFloor || ''}
                    onChange={handleChange}
                  />
                  <lable>Permissible Total BuiltUp  </lable>
                  <input
                    type="text"
                    name=""
                    placeholder=""
                    className={styles.input}
                    value={formData.permissibleBuiltUpTotal || formData.PermissibleBuiltUpTotal || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Total Built-up Area Fields */}
              <div className={styles.fieldGroup}>
                <label htmlFor="totalBuiltUpArea">Total Built up area of Land in sqft. :</label>
                <input
                  type="text"
                  name="totalBuiltUpArea"
                  id="totalBuiltUpArea"
                  value={formData.totalBuiltUpArea || formData.TotalBuiltUpArea || ''}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="totalPermissibleBuiltUpArea">
                  Total Permissible Built up area of Land in sqft. :
                </label>
                <input
                  type="text"
                  name="totalPermissibleBuiltUpArea"
                  id="totalPermissibleBuiltUpArea"
                  value={formData.totalPermissibleBuiltUpArea || formData.TotalPermissibleBuiltUpArea || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Usage */}
              <div className={styles.fieldGroup}>
                <label htmlFor="PropertyUsage">
                  Usage ( Residential / Partly Commercial / Fully Commercial ) :
                </label>
                <input
                  list="PropertyUsageList"
                  name="PropertyUsage"
                  id="PropertyUsage"
                  value={formData.PropertyUsage || formData.propertyUsage || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Partly Commercial">Partly Commercial</option>
                  <option value="Fully Commercial">Fully Commercial</option>
                </datalist>
              </div>

              {/* Ratio Of Each Type */}
              <div className={styles.fieldGroup}>
                <label htmlFor="nameOfvaluationAgency">
                  Ratio Of Each Type ( Residential / Commercial ) :
                </label>
                <input
                  list="NameOfValuationAgencyList"
                  name="nameOfvaluationAgency"
                  id="nameOfvaluationAgency"
                  value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || ''}
                  onChange={handleChange}
                />
                <datalist id="NameOfValuationAgencyList">
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              {/* Nature of Construction */}
              <div className={styles.fieldGroup}>
                <label htmlFor="TypeOfStructure">Nature of Construction :</label>
                <input
                  list="TypeOfStructureList"
                  name="TypeOfStructure"
                  id="TypeOfStructure"
                  value={formData.TypeOfStructure || formData.typeOfStructure || ''}
                  onChange={handleChange}
                />
                <datalist id="TypeOfStructureList">
                  <option value="RCC" />
                  <option value="Load Bearing" />
                  <option value="Steel Structure with bricks wall And AC Sheet roofing" />
                </datalist>
              </div>

              {/* Age of the Property */}
              <div className={styles.fieldGroup}>
                <label htmlFor="PresentAge">Age of the Property :</label>
                <input
                  type="number"
                  name="PresentAge"
                  id="PresentAge"
                  value={formData.PresentAge || formData.presentAge || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Residual Age */}
              <div className={styles.fieldGroup}>
                <label htmlFor="FuturePhysicalLife">Residual Age :</label>
                <input
                  type="number"
                  name="FuturePhysicalLife"
                  id="FuturePhysicalLife"
                  value={formData.FuturePhysicalLife || formData.futurePhysicalLife || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Occupant Name */}
              <div className={styles.fieldGroup}>
                <label htmlFor="OccupantName">Occupant If occupied, Name of the Occupant :</label>
                <input
                  list="OccupantNameList"
                  name="OccupantName"
                  id="OccupantName"
                  value={formData.OccupantName || formData.occupantName || ''}
                  onChange={handleChange}
                />
                <datalist id="OccupantNameList">
                  <option value="SELF OCCUPIED" />
                  <option value="Rented" />
                  <option value="Vacant" />
                  <option value="Under-Construction" />
                </datalist>
              </div>

              {/* If rented */}
              <div className={styles.fieldGroup}>
                <label htmlFor="subLocality">
                  If rented, list of occupants & Some part sale out :
                </label>
                <input
                  list="SubLocalityList"
                  name="subLocality"
                  id="subLocality"
                  value={formData.subLocality || formData.SubLocality || ''}
                  onChange={handleChange}
                />
                <datalist id="SubLocalityList">
                  <option value="NO" />
                  <option value="Yes" />
                </datalist>
              </div>

              {/* Plot demarcated */}
              <div className={styles.fieldGroup}>
                <label htmlFor="PropertyDemarcatedSeparatly">Plot demarcated at site :</label>
                <input
                  list="PropertyDemarcatedSeparatlyList"
                  name="PropertyDemarcatedSeparatly"
                  id="PropertyDemarcatedSeparatly"
                  value={formData.PropertyDemarcatedSeparatly || formData.propertyDemarcatedSeparatly || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyDemarcatedSeparatlyList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>

              {/* Property Identified through */}
              <div className={styles.fieldGroup}>
                <label htmlFor="PropertyIdentifiedThrough">Property Identified through * :</label>
                <input
                  list="PropertyIdentifiedThroughList"
                  name="PropertyIdentifiedThrough"
                  id="PropertyIdentifiedThrough"
                  value={formData.PropertyIdentifiedThrough || formData.propertyIdentifiedThrough || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyIdentifiedThroughList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>

             
                {/* Marketability */}
                <div className={styles.fieldGroup}>
                  <label htmlFor="MarketabilityOfProperty">
                    Marketability of the Property ( Excellent/Good/Average/Poor ) :
                  </label>
                  <input
                    list="MarketabilityList"
                    name="MarketabilityOfProperty"
                    id="MarketabilityOfProperty"
                    value={formData.MarketabilityOfProperty || formData.marketabilityOfProperty || ''}
                    onChange={handleChange}
                  />
                  <datalist id="MarketabilityList">
                    <option value="Average">Average</option>
                    <option value="Poor">Poor</option>
                    <option value="Good">Good</option>
                    <option value="Excellent">Excellent</option>
                  </datalist>
                </div>

                {/* Stage of Construction & % Completed at Last Visit */}
                <div className={styles.gridRow}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="PercentageCompletion">Stage of Construction :</label>
                    <input
                      type="text"
                      name="PercentageCompletion"
                      id="PercentageCompletion"
                      value={formData.PercentageCompletion || formData.percentageCompletion || ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="RecommendedConstructionValue">
                      % of work completed at last visit :
                    </label>
                    <input
                      type="text"
                      name="RecommendedConstructionValue"
                      id="RecommendedConstructionValue"
                      value={formData.RecommendedConstructionValue || formData.recommendedConstructionValue || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {/* Last Visit Date & % Completed on Date */}
                <div className={styles.fieldGroup}>
                  <label htmlFor="lastVisitDate">Last Visit Date :</label>
                  <input
                    type="text"
                    name="lastVisitDate"
                    id="lastVisitDate"
                    value={formData.lastVisitDate || formData.LastVisitDate || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="workCompletedOnDate">% of work completed on date :</label>
                  <input
                    type="text"
                    name="workCompletedOnDate"
                    id="workCompletedOnDate"
                    value={formData.workCompletedOnDate || formData.WorkCompletedOnDate || ''}
                    onChange={handleChange}
                  />
                </div>
             
              {/* Section 4 Header */}
              <div className={styles.sectionHeader}>
                <span>Section 4.</span>
                <lable>Specification & Maintenance</lable>
              </div>

              {/* Foundation / Roof / Flooring */}
              <div className={styles.fieldGroup}>
                <label htmlFor="RoofConstruction">Foundation / Roof / Flooring :</label>
                <input
                  list="RoofConstructionList"
                  name="RoofConstruction"
                  id="RoofConstruction"
                  value={formData.RoofConstruction || formData.roofConstruction || ''}
                  onChange={handleChange}
                />
                <datalist id="RoofConstructionList">
                  <option value="Stone Found" />
                  <option value="Rcc Slab" />
                  <option value="Tin sheet roof" />
                  <option value="Tiles & CC Flooring" />
                  <option value="Wooden ceiling roof structure" />
                </datalist>
              </div>

              {/* Quality of Construction */}
              <div className={styles.fieldGroup}>
                <label htmlFor="QualityOfConstruction">
                  Quality of Construction (Exterior & Interior) :
                </label>
                <input
                  list="QualityOfConstructionList"
                  name="QualityOfConstruction"
                  id="QualityOfConstruction"
                  value={formData.QualityOfConstruction || formData.qualityOfConstruction || ''}
                  onChange={handleChange}
                />
                <datalist id="QualityOfConstructionList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              {/* Maintenance Levels */}
              <div className={styles.fieldGroup}>
                <label htmlFor="MaintenanceLevels">Maintenance Levels :</label>
                <input
                  list="MaintenanceLevelsList"
                  name="MaintenanceLevels"
                  id="MaintenanceLevels"
                  value={formData.MaintenanceLevels || formData.maintenanceLevels || ''}
                  onChange={handleChange}
                />
                <datalist id="MaintenanceLevelsList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              {/* Section 5 Header */}
              <div className={styles.sectionHeader}>
                <span>Section 5.</span>
                <lable>Local Authority Compliance & Safety Aspects</lable>
              </div>

              {/* Setbacks Grid */}
              <div className={styles.gridRow}>
                {/* Setbacks As per Govt By-laws */}
                <div className={styles.subGroup}>
                  <lable>Setbacks (As per Government by Laws)</lable>
                  <div className={styles.gridFourCol}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="govtSetbackFront"> Govt Setback Front Front</label>
                      <input
                        type="text"
                        name="govtSetbackFront"
                        id="govtSetbackFront"
                        placeholder=""
                        className={styles.input}
                        value={formData.govtSetbackFront || formData.GovtSetbackFront || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="govtSetbackBack"> Govt Setback Back </label>
                      <input
                        type="text"
                        name="govtSetbackBack"
                        id="govtSetbackBack"
                        placeholder=""
                        className={styles.input}
                        value={formData.govtSetbackBack || formData.GovtSetbackBack || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="govtSetbackSide1"> Govt Setback Side </label>
                      <input
                        type="text"
                        name="govtSetbackSide1"
                        id="govtSetbackSide1"
                        placeholder=""
                        className={styles.input}
                        value={formData.govtSetbackSide1 || formData.GovtSetbackSide1 || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="govtSetbackSide2">Govt Setback Side</label>
                      
                      <input
                        type="text"
                        name="govtSetbackSide2"
                        id="govtSetbackSide2"
                        placeholder=""
                        className={styles.input}
                        value={formData.govtSetbackSide2 || formData.GovtSetbackSide2 || ''}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>

                {/* Actual Setbacks */}
                <div className={styles.subGroup}>
                  <lable>Actual Setbacks</lable>
                  <div className={styles.gridFourCol}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="actualSetbackFront"> Actual Setbacks Front</label>
                      <input
                        type="text"
                        name="actualSetbackFront"
                        id="actualSetbackFront"
                        placeholder=""
                        className={styles.input}
                        value={formData.actualSetbackFront || formData.ActualSetbackFront || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="actualSetbackBack"> Actual Setback Back</label>
                      <input
                        type="text"
                        name="actualSetbackBack"
                        id="actualSetbackBack"
                        placeholder=""
                        className={styles.input}
                        value={formData.actualSetbackBack || formData.ActualSetbackBack || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="actualSetbackSide1">Actual Setback Side</label>
                      <input
                        type="text"
                        name="actualSetbackSide1"
                        id="actualSetbackSide1"
                        placeholder=""
                        className={styles.input}
                        value={formData.actualSetbackSide1 || formData.ActualSetbackSide1 || ''}
                        onChange={handleChange}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="actualSetbackSide2">Actual Setback Side</label>
                      <input
                        type="text"
                        name="actualSetbackSide2"
                        id="actualSetbackSide2"
                        placeholder=""
                        className={styles.input}
                        value={formData.actualSetbackSide2 || formData.ActualSetbackSide2 || ''}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Type of Structure */}
              <div className={styles.fieldGroup}>
                <label htmlFor="TypeOfStructure2">Type of Structure :</label>
                <input
                  list="TypeOfStructure2List"
                  name="TypeOfStructure2"
                  id="TypeOfStructure2"
                  value={formData.TypeOfStructure2 || formData.typeOfStructure2 || ''}
                  onChange={handleChange}
                />
                <datalist id="TypeOfStructure2List">
                  <option value="RCC" />
                  <option value="Load Bearing" />
                  <option value="Steel Structure with bricks wall And AC Sheet roofing" />
                </datalist>
              </div>

              {/* No. Of Floors */}
              <div className={styles.fieldGroup}>
                <label htmlFor="NoOfFloors">No. Of Floors (Permissible & Actual) :</label>
                <input
                  list="NoOfFloorsList"
                  name="NoOfFloors"
                  id="NoOfFloors"
                  value={formData.NoOfFloors || formData.noOfFloors || ''}
                  onChange={handleChange}
                />
                <datalist id="NoOfFloorsList">
                  <option value="Ground + one">Ground + one</option>
                  <option value="Ground + two">Ground + two</option>
                  <option value="Ground + Three">Ground + Three</option>
                </datalist>
              </div>

              {/* No. of Wings */}
              <div className={styles.fieldGroup}>
                <label htmlFor="noOfWings">No. of Wings :</label>
                <input
                  type="text"
                  name="noOfWings"
                  id="noOfWings"
                  value={formData.noOfWings || formData.NoOfWings || ''}
                  onChange={handleChange}
                />
              </div>

              {/* No. of Flat on each Floor */}
              <div className={styles.fieldGroup}>
                <label htmlFor="noOfFlatOnEachFloor">No. of Flat on each Floor :</label>
                <input
                  type="text"
                  name="noOfFlatOnEachFloor"
                  id="noOfFlatOnEachFloor"
                  value={formData.noOfFlatOnEachFloor || formData.NoOfFlatOnEachFloor || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Internal composition */}
              <div className={styles.fieldGroup}>
                <label htmlFor="internalComposition">Internal composition of the property :</label>
                <input
                  type="text"
                  name="internalComposition"
                  id="internalComposition"
                  value={formData.internalComposition || formData.InternalComposition || ''}
                  onChange={handleChange}
                />
              </div>

              {/* No. of lifts */}
              <div className={styles.fieldGroup}>
                <label htmlFor="noOfLifts">No. of lifts in each wings :</label>
                <input
                  type="text"
                  name="noOfLifts"
                  id="noOfLifts"
                  value={formData.noOfLifts || formData.NoOfLifts || ''}
                  onChange={handleChange}
                />
              </div>

            </>
          )}

          {/* PAGE 5: Building Approvals & Related Documents */}
          {currentPage === 5 && (
            <>
              <div><lable>Building Approvals & Related Documents :</lable></div>
              <div className={styles.fieldGroup}>
                <label htmlFor="approvedPlanDetails">
                  Details of approved plan and plans with approval no and date :
                </label>
                <input
                  type="text"
                  name="approvedPlanDetails"
                  id="approvedPlanDetails"
                  value={formData.approvedPlanDetails || formData.ApprovedPlanDetails || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Construction permission number */}
              <div className={styles.fieldGroup}>
                <label htmlFor="stateName">Construction permission number and date :</label>
                <input
                  list="StateNameList"
                  name="stateName"
                  id="stateName"
                  value={formData.stateName || formData.StateName || ''}
                  onChange={handleChange}
                />
                <datalist id="StateNameList">
                  <option value="Available" />
                  <option value="Not Available" />
                </datalist>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="violationRisk">
                  Violation observed if any Or is there any risk of demolition in case of violation :
                </label>
                <input
                  list="ViolationRiskList"
                  name="violationRisk"
                  id="violationRisk"
                  value={formData.violationRisk || formData.ViolationRisk || ''}
                  onChange={handleChange}
                />
                <datalist id="ViolationRiskList">
                  <option value="Available" />
                  <option value="Not Available" />
                </datalist>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="structureSafety">
                  Structure confirming to safety (load resistance) :
                </label>
                <input
                  list="StructureSafetyList"
                  name="structureSafety"
                  id="structureSafety"
                  value={formData.structureSafety || formData.StructureSafety || ''}
                  onChange={handleChange}
                />
                <datalist id="StructureSafetyList">
                  <option value="Available" />
                  <option value="Not Available" />
                </datalist>
              </div>

              {/* Confirming to local practice */}
              <div className={styles.fieldGroup}>
                <label htmlFor="Propertyareaiscommunitydominatedare">
                  If plans not available then is the structure confirming to the local practice :
                </label>
                <input
                  list="PropertyareaiscommunitydominatedareList"
                  name="Propertyareaiscommunitydominatedare"
                  id="Propertyareaiscommunitydominatedare"
                  value={formData.Propertyareaiscommunitydominatedare || formData.propertyareaiscommunitydominatedare || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyareaiscommunitydominatedareList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>

              {/* Earthquake / Cyclone concern */}
              <div className={styles.fieldGroup}>
                <label htmlFor="earthquakeConcern">
                  As per visual inspections & maintenance levels - Does the Structure raise any concern in event of earthquake, cyclones etc. :
                </label>
                <input
                  list="EarthquakeConcernList"
                  name="earthquakeConcern"
                  id="earthquakeConcern"
                  value={formData.earthquakeConcern || formData.EarthquakeConcern || ''}
                  onChange={handleChange}
                />
                <datalist id="EarthquakeConcernList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>
            </>
          )}

          {/* PAGE 6: Property Valuation (Independent House/Bungalow) */}
          {currentPage === 6 && (
            <>
      

              {/* Cost of Land */}
              <div className={styles.gridFiveCol}>
                <label htmlFor="Sec6LandArea">Cost of Land in SQ.MTR.</label>
                 <label htmlFor="Sec6LandArea"> Land in Area SQ.MTR.</label>
                <input
                  type="text"
                  name="Sec6LandArea"
                  id="Sec6LandArea"
                  placeholder="Area"
                  className={styles.input}
                  value={formData.Sec6LandArea || formData.sec6LandArea || ''}
                  onChange={handleChange}
                />
                 <label htmlFor="Sec6LandArea"> Land in Cost SQ.MTR.</label>
                <input
                  type="text"
                  name="Sec6LandRate"
                  id="Sec6LandRate"
                  placeholder="Rate"
                  className={styles.input}
                  value={formData.Sec6LandRate || formData.sec6LandRate || ''}
                  onChange={handleChange}
                />
                <label htmlFor="Sec6LandValue">DLC Value in Rs.</label>
                <input
                  type="text"
                  name="Sec6LandValue"
                  id="Sec6LandValue"
                  placeholder="Auto"
                  className={styles.input}
                  value={formData.Sec6LandValue || formData.sec6LandValue || ''}
                  onChange={handleChange}
                  readOnly
                  style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                />
              </div>

              {/* Cost of Const. Of Basement */}
              <div className={styles.gridFiveCol}>
                <label htmlFor="S6_Basement_Area">Cost of Const. Of Basement</label>
                 <label htmlFor="S6_Basement_Area"> Basement Floor Area</label>
                <input
                  type="text"
                  name="S6_Basement_Area"
                  id="S6_Basement_Area"
                  placeholder="Area"
                  className={styles.input}
                  value={formData.S6_Basement_Area || formData.s6_Basement_Area || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_Basement_Area"> Basement Floor Area Rate</label>
                <input
                  type="text"
                  name="S6_Basement_Rate"
                  id="S6_Basement_Rate"
                  placeholder="Rate"
                  className={styles.input}
                  value={formData.S6_Basement_Rate || formData.s6_Basement_Rate || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_Basement_Value">Market Value in Rs.</label>
                <input
                  type="text"
                  name="S6_Basement_Value"
                  id="S6_Basement_Value"
                  placeholder="Auto"
                  className={styles.input}
                  value={formData.S6_Basement_Value || formData.s6_Basement_Value || ''}
                  readOnly
                  style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                />
              </div>

              {/* Cost of Const. Of G.F. */}
              <div className={styles.gridFiveCol}>
                <label htmlFor="S6_GF_Area">Cost of Const. Of Ground  Floor</label>
                <label htmlFor="S6_GF_Area">Cost of Const. Of Ground  Floor Area</label>
                <input
                  type="text"
                  name="S6_GF_Area"
                  id="S6_GF_Area"
                  placeholder="Area"
                  className={styles.input}
                  value={formData.S6_GF_Area || formData.s6_GF_Area || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_GF_Area">Cost of Const. Of Ground  Rate</label>
                <input
                  type="text"
                  name="S6_GF_Rate"
                  id="S6_GF_Rate"
                  placeholder="Rate"
                  className={styles.input}
                  value={formData.S6_GF_Rate || formData.s6_GF_Rate || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_GF_Value">Market Value in Rs.</label>
                <input
                  type="text"
                  name="S6_GF_Value"
                  id="S6_GF_Value"
                  placeholder="Auto"
                  className={styles.input}
                  value={formData.S6_GF_Value || formData.s6_GF_Value || ''}
                  readOnly
                  style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                />
              </div>

              {/* Cost of Const. Of F.F. */}
              <div className={styles.gridFiveCol}>
                <label htmlFor="S6_FF_Area">Cost of Const. Of First Floor.</label>
                <label htmlFor="S6_FF_Area">Cost of Const. Of First Floor. Area</label>
                <input
                  type="text"
                  name="S6_FF_Area"
                  id="S6_FF_Area"
                  placeholder="Area"
                  className={styles.input}
                  value={formData.S6_FF_Area || formData.s6_FF_Area || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_FF_Area">Cost of Const. Of First Floor Cost</label>
                <input
                  type="text"
                  name="S6_FF_Rate"
                  id="S6_FF_Rate"
                  placeholder="Rate"
                  className={styles.input}
                  value={formData.S6_FF_Rate || formData.s6_FF_Rate || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_FF_Value">Market Value in Rs.</label>
                <input
                  type="text"
                  name="S6_FF_Value"
                  id="S6_FF_Value"
                  placeholder="Auto"
                  className={styles.input}
                  value={formData.S6_FF_Value || formData.s6_FF_Value || ''}
                  readOnly
                  style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                />
              </div>

              {/* Cost of Const. Of S.F. */}
              <div className={styles.gridFiveCol}>
                <label htmlFor="S6_SF_Area">Cost of Const. Of Second Floor.</label>
                <label htmlFor="S6_SF_Area">Cost of Const. Of Second Floor Area</label>
                <input
                  type="text"
                  name="S6_SF_Area"
                  id="S6_SF_Area"
                  placeholder="Area"
                  className={styles.input}
                  value={formData.S6_SF_Area || formData.s6_SF_Area || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_SF_Area">Cost of Const. Of Second Floor Area Rate</label> 
                <input
                  type="text"
                  name="S6_SF_Rate"
                  id="S6_SF_Rate"
                  placeholder="Rate"
                  className={styles.input}
                  value={formData.S6_SF_Rate || formData.s6_SF_Rate || ''}
                  onChange={handleChange}
                />
                <label htmlFor="S6_SF_Value">Market Value in Rs.</label>
                <input
                  type="text"
                  name="S6_SF_Value"
                  id="S6_SF_Value"
                  placeholder="Auto"
                  className={styles.input}
                  value={formData.S6_SF_Value || formData.s6_SF_Value || ''}
                  readOnly
                  style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                />
              </div>

              <div className={styles.subGroup}>
                {/* Cost of Const. Of 4th Floor (Sec 6) */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S6_4F_Area">Cost of Const. Of 4th Floor.</label>
                  <label htmlFor="S6_4F_Area">Cost of Const. Of 4th Floor Area</label>
                  <input
                    type="text"
                    name="S6_4F_Area"
                    id="S6_4F_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S6_4F_Area || formData.s6_4F_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S6_4F_Area">Cost of Const. Of 4th Floor. Rate</label>
                  <input
                    type="text"
                    name="S6_4F_Rate"
                    id="S6_4F_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S6_4F_Rate || formData.s6_4F_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S6_4F_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S6_4F_Value"
                    id="S6_4F_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S6_4F_Value || formData.s6_4F_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Total Cost of Property (Sec 6) */}
                <div className={styles.fieldGroup}>
                  <label htmlFor="S6_TotalCost">Total Cost of Property.</label>
                  <input
                    type="text"
                    name="S6_TotalCost"
                    id="S6_TotalCost"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S6_TotalCost || formData.s6_TotalCost || ''}
                    readOnly
                    style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }}
                  />
                </div>
              </div>
            </>
          )}

          {/* PAGE 7: Market Value */}
          {currentPage === 7 && (
            <>
              <div className={styles.subGroup}>

                {/* MARKET VALUE Heading */}
                <div className={styles.sectionHeader}>
                  <lable>MARKET VALUE</lable>
                </div>
            
                {/* Cost of Land in SQ.FT. */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="Sec7LandArea">Cost of Land in SQ.FT.</label>
                  <label htmlFor="Sec7LandArea">Land in  Area SQ.FT.</label>
                  <input
                    type="text"
                    name="Sec7LandArea"
                    id="Sec7LandArea"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.Sec7LandArea || formData.sec7LandArea || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="Sec7LandArea">Cost of Land in  Rate SQ.FT.</label>
                  <input
                    type="text"
                    name="Sec7LandRate"
                    id="Sec7LandRate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.Sec7LandRate || formData.sec7LandRate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="Sec7LandValue">Market Rate</label>
                  <input
                    type="text"
                    name="Sec7LandValue"
                    id="Sec7LandValue"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.Sec7LandValue || formData.sec7LandValue || ''}
                    onChange={handleChange}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of Basement */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_Basement_Area">Cost of Const. Of Basement</label>
                  <label htmlFor="S7_Basement_Area">Const. Of Basement Area</label>
                  <input
                    type="text"
                    name="S7_Basement_Area"
                    id="S7_Basement_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_Basement_Area || formData.s7_Basement_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_Basement_Area">Const. Of Basement Rate</label>
                  <input
                    type="text"
                    name="S7_Basement_Rate"
                    id="S7_Basement_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_Basement_Rate || formData.s7_Basement_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_Basement_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_Basement_Value"
                    id="S7_Basement_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_Basement_Value || formData.s7_Basement_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of G.F. */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_GF_Area">Cost of Const. Of Ground Floor</label>
                  <label htmlFor="S7_GF_Area"> Const. Of Ground Floor Area</label>
                  <input
                    type="text"
                    name="S7_GF_Area"
                    id="S7_GF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_GF_Area || formData.s7_GF_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_GF_Area"> Const. Of Ground Floor Rate</label>
                  <input
                    type="text"
                    name="S7_GF_Rate"
                    id="S7_GF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_GF_Rate || formData.s7_GF_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_GF_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_GF_Value"
                    id="S7_GF_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_GF_Value || formData.s7_GF_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of F.F. */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_FF_Area">Cost of Const. Of First Floor</label>
                  <label htmlFor="S7_FF_Area">Const. Of First Floor Area</label>
                  <input
                    type="text"
                    name="S7_FF_Area"
                    id="S7_FF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_FF_Area || formData.s7_FF_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_FF_Area">Const. Of First Floor Rate</label>
                  <input
                    type="text"
                    name="S7_FF_Rate"
                    id="S7_FF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_FF_Rate || formData.s7_FF_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_FF_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_FF_Value"
                    id="S7_FF_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_FF_Value || formData.s7_FF_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of S.F. */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_SF_Area">Cost of Const. Of Second Floor</label>
                   <label htmlFor="S7_SF_Area"> Const. Of Second Floor Area</label>
                  <input
                    type="text"
                    name="S7_SF_Area"
                    id="S7_SF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_SF_Area || formData.s7_SF_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_SF_Area"> Const. Of Second Floor Rate</label>
                  <input
                    type="text"
                    name="S7_SF_Rate"
                    id="S7_SF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_SF_Rate || formData.s7_SF_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_SF_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_SF_Value"
                    id="S7_SF_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_SF_Value || formData.s7_SF_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of T.F */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_TF_Area">Cost of Const. Of Third Floor</label>
                   <label htmlFor="S7_TF_Area">Const. Of Third Floor Area</label>
                  <input
                    type="text"
                    name="S7_TF_Area"
                    id="S7_TF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_TF_Area || formData.s7_TF_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_TF_Area">Const. Of Third Floor Rate</label>
                  <input
                    type="text"
                    name="S7_TF_Rate"
                    id="S7_TF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_TF_Rate || formData.s7_TF_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_TF_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_TF_Value"
                    id="S7_TF_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_TF_Value || formData.s7_TF_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                {/* Cost of Const. Of 4th Floor */}
                <div className={styles.gridFiveCol}>
                  <label htmlFor="S7_4F_Area">Cost of Const. Of 4th Floor</label>
                   <label htmlFor="S7_4F_Area">Cost of Const. Of 4th Floor Area</label>
                  <input
                    type="text"
                    name="S7_4F_Area"
                    id="S7_4F_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.S7_4F_Area || formData.s7_4F_Area || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_4F_Area">Cost of Const. Of 4th Floor Area Rate</label>
                  <input
                    type="text"
                    name="S7_4F_Rate"
                    id="S7_4F_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.S7_4F_Rate || formData.s7_4F_Rate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="S7_4F_Value">Market Value in Rs.</label>
                  <input
                    type="text"
                    name="S7_4F_Value"
                    id="S7_4F_Value"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.S7_4F_Value || formData.s7_4F_Value || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>
              </div>

              {/* Total Cost of Property */}
              <div className={styles.fieldGroup}>
                <label htmlFor="S7_TotalCost">Total Cost of Property :</label>
                <input
                  type="text"
                  name="S7_TotalCost"
                  id="S7_TotalCost"
                  value={formData.S7_TotalCost || formData.s7_TotalCost || ''}
                  readOnly
                  style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="Conservative80">Conservative Value ( Sale within 80 % ) :</label>
                <input
                  type="text"
                  name="Conservative80"
                  id="Conservative80"
                  value={formData.Conservative80 || formData.conservative80 || ''}
                  readOnly
                  style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="Conservative70">Conservative Value ( Sale within 70 % ) :</label>
                <input
                  type="text"
                  name="Conservative70"
                  id="Conservative70"
                  value={formData.Conservative70 || formData.conservative70 || ''}
                  readOnly
                  style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }}
                />
              </div>
            </>
          )}
          {/* PAGE 8: PRICE CONFIRM FROM */}
          {currentPage === 8 && (
            <>
              <div><h3>PRICE CONFIRM FROM :</h3></div>

              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="localDealerName">
                    Local Property Dealer/ Local Person Name :
                  </label>
                  <input
                    type="text"
                    name="localDealerName"
                    id="localDealerName"
                    value={formData.localDealerName || formData.LocalDealerName || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="localPersonName">
                    Name of Local Person / Property Dealer :
                  </label>
                  <input
                    type="text"
                    name="localPersonName"
                    id="localPersonName"
                    value={formData.localPersonName || formData.LocalPersonName || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="localDealerNo">
                    Local Dealer No./ Local Dealer Shop Name :
                  </label>
                  <input
                    type="text"
                    name="localDealerNo"
                    id="localDealerNo"
                    value={formData.localDealerNo || formData.LocalDealerNo || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="shopName">Number / Shop Name :</label>
                  <input
                    type="text"
                    name="shopName"
                    id="shopName"
                    value={formData.shopName || formData.ShopName || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="valuRateByDealer">Value Rate According To Dealer :</label>
                  <input
                    type="text"
                    name="valuRateByDealer"
                    id="valuRateByDealer"
                    value={formData.valuRateByDealer || formData.ValuRateByDealer || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="rateAsPerMarket">ACCORDING TO MARKET SITUATION :</label>
                  <input
                    type="text"
                    name="rateAsPerMarket"
                    id="rateAsPerMarket"
                    value={formData.rateAsPerMarket || formData.RateAsPerMarket || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </>
          )}

          {/* PAGE 9: Remarks/Observations */}
          {currentPage === 9 && (
            <div className={styles.formSection}>
              {/* Section 7 Header */}

              {/* Remarks / Observation */}
              <div className={styles.subGroup}>
                <lable>Remarks/Observation :</lable>

                {[1, 2, 3, 4, 5].map((n) => (
                  <div className={styles.fieldGroup} key={n}>
                    <label htmlFor={`Remark${n}`}>Remark {n} :</label>
                    <input
                      type="text"
                      id={`Remark${n}`}
                      name={`remark${n}`}
                      list={`Remark${n}List`}
                      value={formData[`remark${n}`] || formData[`Remark${n}`] || ''}
                      onChange={handleChange}
                    />
                    <datalist id={`Remark${n}List`}>
                      <option value="" />
                      <option value="Address - " />
                      <option value="Area " />
                      <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,Commencement Certificate, Approved Drawing plan" />
                      <option value="Unit number, Name plate and society board is not displayed on site. Property is identified through Person met at the site" />
                    </datalist>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAGE 10: Property verified Details */}
          {currentPage === 10 && (
            <>
              <div className={styles.gridThreeCol}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="nameOfConsumer">Name of Consumer :</label>
                  <input
                    type="text"
                    name="nameOfConsumer"
                    id="nameOfConsumer"
                    value={formData.nameOfConsumer || formData.NameOfConsumer || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="electMeterNumber">Elect. Meter Number :</label>
                  <input
                    type="text"
                    name="electMeterNumber"
                    id="electMeterNumber"
                    value={formData.electMeterNumber || formData.ElectMeterNumber || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="electBillNumber">Elect. Bill Number :</label>
                  <input
                    type="text"
                    name="electBillNumber"
                    id="electBillNumber"
                    value={formData.electBillNumber || formData.ElectBillNumber || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Person Met at Site & Relation */}
              <div className={styles.gridRow}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="personMetAtSiteName">Name of the person met at a site :</label>
                  <input
                    type="text"
                    name="personMetAtSiteName"
                    id="personMetAtSiteName"
                    value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="relationWithApplicant">Relation with Applicant :</label>
                  <input
                    type="text"
                    name="relationWithApplicant"
                    id="relationWithApplicant"
                    value={formData.relationWithApplicant || formData.RelationWithApplicant || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Proposed Construction / Renovation */}
              <div className={styles.subGroup}>
                <div className={styles.gridFourCol}>
                  <label>PROPOSED CONSTRUCTION / RENOVATION</label>
                </div>
                <div className={styles.gridFourCol}>
                  <label htmlFor="proposedArea">ESTIMATE VALUE</label>
                   <label htmlFor="proposedArea">Estimate Value  Area ( To Be Constructed )</label>
                  <input
                    type="text"
                    name="proposedArea"
                    id="proposedArea"
                    placeholder=""
                    className={styles.input}
                    value={formData.proposedArea || formData.ProposedArea || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="proposedArea">Estimate Value  Unit Rate ( In Sq.FT. )</label>
                  <input
                    type="text"
                    name="proposedUnitRate"
                    id="proposedUnitRate"
                    placeholder=""
                    className={styles.input}
                    value={formData.proposedUnitRate || formData.ProposedUnitRate || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="proposedArea">Estimate Value  Total Estimated Value</label>
                  <input
                    type="text"
                    name="proposedTotalValue"
                    id="proposedTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.proposedTotalValue || formData.ProposedTotalValue || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </>
          )}

          {/* PAGE 11: Declaration */}
          {currentPage === 11 && (
            <>
              <div>
                {/* Declaration Section */}
                <div className={styles.subGroup}>
                  <lable>Declaration :</lable>
                  <p>
                    (1) The property was inspected by our Engineer{' '}
                    <input
                      type="text"
                      name="inspectedByEngineer"
                      id="inspectedByEngineer"
                      placeholder=""
                      className={styles.inlineInput}
                      value={formData.inspectedByEngineer || formData.InspectedByEngineer || ''}
                      onChange={handleChange}
                    />
                    <br />
                    (2) We have no direct or indirect interest in the property valued.
                    <br />
                    (3) The information furnished above is true and correct to the best of our knowledge and belief and takes into account information and / or documents submitted or shown to us by the client.
                    <br />
                    (4) The fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. The client is free to obtain other independent opinions on the same.
                    <br />
                    (5) The fair market value of such properties / localities may increase or decrease, depending on the future market conditions and scenarios.
                    <br />
                    (6) This report does not certify or confirm any ownership or title of the property that has been valued.
                  </p>
                </div>

                {/* Latitude & Longitude */}
                <div className={styles.gridRow}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="Latitude">Latitude :</label>
                    <input
                      type="text"
                      name="Latitude"
                      id="Latitude"
                      value={formData.Latitude || formData.latitude || ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="Longitude">Longitude :</label>
                    <input
                      type="text"
                      name="Longitude"
                      id="Longitude"
                      value={formData.Longitude || formData.longitude || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* PAGE 12: Photo Uploads */}
          {currentPage === 12 && (
            <>
              <h3>Satellite Map :</h3>
              <label htmlFor="satelliteMap">Upload photo satelite map</label><br />
              <input
                type="file"
                id="satelliteMap"
                className={styles.fileInput}
                name="satelliteMap"
                accept="image/*"
                onChange={(e) => handleImageChange("satelliteMap", e)}
              />
              {(formData.satelliteMap || formData.SatelliteMap) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.satelliteMap || formData.SatelliteMap}
                    alt="Satellite Map Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}

              <h4>PHOTOGRAPHS OF PROPERTY</h4>
              <label htmlFor="hall">Upload photo Hall</label><br />
              <input
                type="file"
                id="hall"
                className={styles.fileInput}
                name="hall"
                accept="image/*"
                onChange={(e) => handleImageChange("hall", e)}
              />
              {(formData.hall || formData.Hall) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.hall || formData.Hall}
                    alt="Hall Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />
              <label htmlFor="kitchen">Upload photo Kichen :</label><br />
              <input
                type="file"
                id="kitchen"
                className={styles.fileInput}
                name="kitchen"
                accept="image/*"
                onChange={(e) => handleImageChange("kitchen", e)}
              />
              {(formData.kitchen || formData.Kitchen) && (
                <div className={styles.imagePreview}>
                  <img src={formData.kitchen || formData.Kitchen} alt="Kitchen Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="bedroom">Upload photo Bedroom :</label><br />
              <input
                type="file"
                id="bedroom"
                className={styles.fileInput}
                name="bedroom"
                accept="image/*"
                onChange={(e) => handleImageChange("bedroom", e)}
              />
              {(formData.bedroom || formData.Bedroom) && (
                <div className={styles.imagePreview}>
                  <img src={formData.bedroom || formData.Bedroom} alt="Bedroom Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="otherRoom">Upload photo other room :</label><br />
              <input
                type="file"
                id="otherRoom"
                className={styles.fileInput}
                name="otherRoom"
                accept="image/*"
                onChange={(e) => handleImageChange("otherRoom", e)}
              />
              {(formData.otherRoom || formData.OtherRoom) && (
                <div className={styles.imagePreview}>
                  <img src={formData.otherRoom || formData.OtherRoom} alt="Other Room Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="otherPhoto">Upload photo other photo :</label><br />
              <input
                type="file"
                id="otherPhoto"
                className={styles.fileInput}
                name="otherPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("otherPhoto", e)}
              />
              {(formData.otherPhoto || formData.OtherPhoto) && (
                <div className={styles.imagePreview}>
                  <img src={formData.otherPhoto || formData.OtherPhoto} alt="Other Photo Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="externalPhoto">Upload photo external photo :</label><br />
              <input
                type="file"
                id="externalPhoto"
                className={styles.fileInput}
                name="externalPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("externalPhoto", e)}
              />
              {(formData.externalPhoto || formData.ExternalPhoto) && (
                <div className={styles.imagePreview}>
                  <img src={formData.externalPhoto || formData.ExternalPhoto} alt="External Photo Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="frontSite">Upload photo front site :</label><br />
              <input
                type="file"
                id="frontSite"
                className={styles.fileInput}
                name="frontSite"
                accept="image/*"
                onChange={(e) => handleImageChange("frontSite", e)}
              />
              {(formData.frontSite || formData.FrontSite) && (
                <div className={styles.imagePreview}>
                  <img src={formData.frontSite || formData.FrontSite} alt="Front Site Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="roadSite">Upload photo road site :</label><br />
              <input
                type="file"
                id="roadSite"
                className={styles.fileInput}
                name="roadSite"
                accept="image/*"
                onChange={(e) => handleImageChange("roadSite", e)}
              />
              {(formData.roadSite || formData.RoadSite) && (
                <div className={styles.imagePreview}>
                  <img src={formData.roadSite || formData.RoadSite} alt="Road Site Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label><br />
              <input
                type="file"
                id="selfieWithProperty"
                name="selfieWithProperty"
                accept="image/*"
                className={styles.fileInput}
                onChange={(e) => handleImageChange("selfieWithProperty", e)}
              />
              {(formData.selfieWithProperty || formData.SelfieWithProperty) && (
                <div className={styles.imagePreview}>
                  <img src={formData.selfieWithProperty || formData.SelfieWithProperty} alt="Selfie with Property Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label><br />
              <input
                type="file"
                id="selfieWithPerson"
                className={styles.fileInput}
                name="selfieWithPerson"
                accept="image/*"
                onChange={(e) => handleImageChange("selfieWithPerson", e)}
              />
              {(formData.selfieWithPerson || formData.SelfieWithPerson) && (
                <div className={styles.imagePreview}>
                  <img src={formData.selfieWithPerson || formData.SelfieWithPerson} alt="Selfie with Person Preview" className={styles.previewImage} />
                </div>
              )}
              <br />

            </>
          )}

        </div>

        {/* Navigation Buttons */}
        <div className={styles.navigationButtons}>
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className={`${styles.navBtn} ${styles.prevBtn}`}
          >
            ← Previous
          </button>

          <div className={styles.submitRow}>
            <button
              type="button"
              className={styles.saveDraftBtn}
              onClick={handleSaveDraft}
              disabled={isSaving || isUploading}
            >
              {isSaving ? "Saving..." : "Save Draft"}
            </button>
            {currentPage === totalPages && (
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={isUploading || isSaving}
              >
                {isUploading ? "Submitting..." : "Submit"}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className={`${styles.navBtn} ${styles.nextBtn}`}
          >
            Next →
          </button>
        </div>

        {saveMessage && (
          <div className={styles.saveMessage}>
            {saveMessage}
          </div>
        )}

      </form>

    </div>
  )
}





